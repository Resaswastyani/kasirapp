-- =========================================================
--  KASIRA — skema database aplikasi kasir (PostgreSQL / Neon)
--  Aman dijalankan berulang kali (idempotent).
-- =========================================================

create table if not exists users (
  id             serial primary key,
  name           text        not null,
  username       text        not null unique,
  password_hash  text        not null,
  role           text        not null check (role in ('super_admin','owner','manager','kasir')),
  is_active      boolean     not null default true,
  created_at     timestamptz not null default now(),
  last_login_at  timestamptz
);

create table if not exists categories (
  id    serial primary key,
  name  text not null unique,
  slug  text not null unique,
  sort  int  not null default 0
);

create table if not exists products (
  id           serial primary key,
  sku          text        not null unique,
  name         text        not null,
  edition      text        not null default 'Koleksi',
  brand        text        not null default '',
  category_id  int         references categories(id) on delete set null,
  price        int         not null check (price >= 0),
  cost         int         not null default 0 check (cost >= 0),
  stock        int         not null default 0 check (stock >= 0),
  size         text        not null default '',
  material     text        not null default '',
  color        text        not null default '',
  condition    text        not null default 'Baru',
  description  text        not null default '',
  image        text        not null default '',
  is_active    boolean     not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists products_category_idx on products(category_id);

create table if not exists store_settings (
  id              int primary key default 1 check (id = 1),
  store_name      text    not null default 'KASIRA Store',
  address         text    not null default '',
  phone           text    not null default '',
  tax_rate        numeric(5,2) not null default 0,
  receipt_footer  text    not null default 'Terima kasih sudah berbelanja!',
  updated_at      timestamptz not null default now()
);
insert into store_settings (id) values (1) on conflict (id) do nothing;

create sequence if not exists invoice_seq;

create table if not exists sales (
  id              serial primary key,
  invoice_no      text        not null unique,
  cashier_id      int         not null references users(id),
  subtotal        int         not null default 0,
  discount        int         not null default 0,
  tax             int         not null default 0,
  total           int         not null default 0,
  payment_method  text        not null check (payment_method in ('tunai','qris','debit','transfer')),
  paid            int         not null default 0,
  change_amount   int         not null default 0,
  customer_name   text        not null default '',
  note            text        not null default '',
  status          text        not null default 'selesai' check (status in ('selesai','void')),
  voided_by       int         references users(id),
  voided_at       timestamptz,
  void_reason     text,
  created_at      timestamptz not null default now()
);
create index if not exists sales_created_idx on sales(created_at desc);
create index if not exists sales_cashier_idx on sales(cashier_id);

create table if not exists sale_items (
  id          serial primary key,
  sale_id     int  not null references sales(id) on delete cascade,
  product_id  int  references products(id) on delete set null,
  name        text not null,
  price       int  not null,
  qty         int  not null check (qty > 0),
  subtotal    int  not null
);
create index if not exists sale_items_sale_idx on sale_items(sale_id);
create index if not exists sale_items_product_idx on sale_items(product_id);

create table if not exists activity_logs (
  id          bigserial primary key,
  user_id     int references users(id) on delete set null,
  action      text not null,
  detail      text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists activity_logs_created_idx on activity_logs(created_at desc);

-- ---------------------------------------------------------
--  Nomor invoice: INV-YYMMDD-00001 (zona waktu Asia/Jakarta)
-- ---------------------------------------------------------
create or replace function gen_invoice() returns text language sql as $$
  select 'INV-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' ||
         lpad(nextval('invoice_seq')::text, 5, '0');
$$;

-- ---------------------------------------------------------
--  Checkout atomik: cek stok, kurangi stok, simpan transaksi.
--  p_items = [{"product_id": 1, "qty": 2}, ...]
-- ---------------------------------------------------------
create or replace function create_sale(
  p_cashier  int,
  p_items    jsonb,
  p_discount int,
  p_method   text,
  p_paid     int,
  p_customer text,
  p_note     text
) returns int language plpgsql as $$
declare
  v_sale     int;
  v_sub      bigint := 0;
  v_rate     numeric;
  v_tax      int;
  v_total    int;
  r          record;
  v_prod     record;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang masih kosong';
  end if;

  select tax_rate into v_rate from store_settings where id = 1;

  insert into sales (invoice_no, cashier_id, payment_method, customer_name, note)
  values (gen_invoice(), p_cashier, p_method, coalesce(p_customer, ''), coalesce(p_note, ''))
  returning id into v_sale;

  for r in
    select (e->>'product_id')::int as pid, sum((e->>'qty')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if r.qty is null or r.qty <= 0 then
      raise exception 'Jumlah barang tidak valid';
    end if;

    select id, name, price, stock, is_active into v_prod
    from products where id = r.pid for update;

    if not found or not v_prod.is_active then
      raise exception 'Produk tidak tersedia lagi';
    end if;
    if v_prod.stock < r.qty then
      raise exception 'Stok "%" tinggal %', v_prod.name, v_prod.stock;
    end if;

    update products set stock = stock - r.qty, updated_at = now() where id = r.pid;

    insert into sale_items (sale_id, product_id, name, price, qty, subtotal)
    values (v_sale, v_prod.id, v_prod.name, v_prod.price, r.qty, v_prod.price * r.qty);

    v_sub := v_sub + v_prod.price * r.qty;
  end loop;

  if p_discount < 0 or p_discount > v_sub then
    raise exception 'Diskon tidak valid';
  end if;

  v_tax   := round((v_sub - p_discount) * coalesce(v_rate, 0) / 100.0);
  v_total := v_sub - p_discount + v_tax;

  if p_method = 'tunai' and coalesce(p_paid, 0) < v_total then
    raise exception 'Uang yang dibayar kurang';
  end if;

  update sales set
    subtotal      = v_sub,
    discount      = p_discount,
    tax           = v_tax,
    total         = v_total,
    paid          = case when p_method = 'tunai' then p_paid else v_total end,
    change_amount = case when p_method = 'tunai' then p_paid - v_total else 0 end
  where id = v_sale;

  return v_sale;
end $$;

-- ---------------------------------------------------------
--  Batalkan transaksi (void) & kembalikan stok.
-- ---------------------------------------------------------
create or replace function void_sale(p_sale int, p_user int, p_reason text)
returns void language plpgsql as $$
begin
  update sales
     set status = 'void', voided_by = p_user, voided_at = now(), void_reason = p_reason
   where id = p_sale and status = 'selesai';
  if not found then
    raise exception 'Transaksi tidak ditemukan atau sudah dibatalkan';
  end if;

  update products p
     set stock = p.stock + si.qty, updated_at = now()
    from (select product_id, sum(qty) as qty
            from sale_items where sale_id = p_sale and product_id is not null
           group by product_id) si
   where p.id = si.product_id;
end $$;
