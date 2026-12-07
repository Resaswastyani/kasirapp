import 'server-only';
import { one, q } from './db';
import type { Category, Product, Sale, SaleItem, StoreSettings, UserRow } from './types';

// Gambar bawaan lama (ilustrasi .svg) sudah diganti versi .webp. Jalur lama yang masih
// tersimpan di database dibaca sebagai jalur baru, jadi tidak pernah tampil rusak.
const IMAGE = String.raw`regexp_replace(p.image, '^(/products/[a-z-]+)[.]svg$', '\1.webp') as image`;

const PRODUCT_COLS = `p.id, p.sku, p.name, p.edition, p.brand, p.category_id, c.name as category, p.price, p.cost,
  p.stock, p.size, p.material, p.color, p.condition, p.description, ${IMAGE}, p.is_active`;

export async function listProducts(opts: { includeInactive?: boolean } = {}): Promise<Product[]> {
  return q<Product>(
    `select ${PRODUCT_COLS} from products p left join categories c on c.id = p.category_id
     ${opts.includeInactive ? '' : 'where p.is_active'}
     order by c.sort nulls last, p.id`,
  );
}

export async function getProduct(id: number): Promise<Product | null> {
  return one<Product>(`select ${PRODUCT_COLS} from products p left join categories c on c.id = p.category_id where p.id = $1`, [id]);
}

export async function listCategories(): Promise<Category[]> {
  return q<Category>('select id, name, slug, sort from categories order by sort, name');
}

export async function getSettings(): Promise<StoreSettings> {
  const s = await one<StoreSettings>(
    'select store_name, address, phone, tax_rate::float as tax_rate, receipt_footer from store_settings where id = 1',
  );
  return s ?? { store_name: 'KASIRA', address: '', phone: '', tax_rate: 0, receipt_footer: '' };
}

const SALE_COLS = `s.id, s.invoice_no, s.cashier_id, u.name as cashier_name, s.subtotal, s.discount, s.tax, s.total,
  s.payment_method, s.paid, s.change_amount, s.customer_name, s.note, s.status, s.void_reason,
  v.name as voided_by_name, s.voided_at, s.created_at,
  (select coalesce(sum(qty), 0)::int from sale_items si where si.sale_id = s.id) as item_count`;

export type SalesFilter = {
  from?: string; // YYYY-MM-DD (WIB)
  to?: string;
  cashierId?: number;
  status?: 'selesai' | 'void';
  method?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export async function listSales(f: SalesFilter): Promise<{ rows: Sale[]; total: number; sum: number }> {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (clause: string, v: unknown) => {
    params.push(v);
    where.push(clause.replace('?', `$${params.length}`));
  };
  if (f.from) add(`(s.created_at at time zone 'Asia/Jakarta')::date >= ?::date`, f.from);
  if (f.to) add(`(s.created_at at time zone 'Asia/Jakarta')::date <= ?::date`, f.to);
  if (f.cashierId) add('s.cashier_id = ?', f.cashierId);
  if (f.status) add('s.status = ?', f.status);
  if (f.method) add('s.payment_method = ?', f.method);
  if (f.search) {
    params.push(`%${f.search}%`);
    const i = params.length;
    where.push(`(s.invoice_no ilike $${i} or s.customer_name ilike $${i})`);
  }
  const w = where.length ? 'where ' + where.join(' and ') : '';
  const limit = Math.min(f.limit ?? 50, 200);
  const offset = f.offset ?? 0;

  const [rows, agg] = await Promise.all([
    q<Sale>(
      `select ${SALE_COLS} from sales s join users u on u.id = s.cashier_id left join users v on v.id = s.voided_by
       ${w} order by s.created_at desc limit ${limit} offset ${offset}`,
      params,
    ),
    one<{ total: number; sum: number }>(
      `select count(*)::int as total, coalesce(sum(case when s.status = 'selesai' then s.total end), 0)::bigint::float as sum
       from sales s ${w}`,
      params,
    ),
  ]);
  return { rows, total: agg?.total ?? 0, sum: agg?.sum ?? 0 };
}

export async function getSale(id: number): Promise<Sale | null> {
  const sale = await one<Sale>(
    `select ${SALE_COLS} from sales s join users u on u.id = s.cashier_id left join users v on v.id = s.voided_by where s.id = $1`,
    [id],
  );
  if (!sale) return null;
  sale.items = await q<SaleItem>(
    'select id, product_id, name, price, qty, subtotal from sale_items where sale_id = $1 order by id',
    [id],
  );
  return sale;
}

export async function listUsers(): Promise<UserRow[]> {
  return q<UserRow>(
    `select id, name, username, role, is_active, created_at, last_login_at from users
     order by array_position(array['super_admin','owner','manager','kasir'], role), id`,
  );
}

export type LogRow = { id: number; user_name: string | null; role: string | null; action: string; detail: string; created_at: string };

export async function listLogs(limit = 200): Promise<LogRow[]> {
  return q<LogRow>(
    `select l.id, u.name as user_name, u.role, l.action, l.detail, l.created_at
     from activity_logs l left join users u on u.id = l.user_id
     order by l.created_at desc limit $1`,
    [limit],
  );
}

/* ------------------------------ Dashboard ------------------------------ */

export type DashboardData = {
  days: number;
  kpi: { revenue: number; orders: number; items: number; avg: number; profit: number };
  prev: { revenue: number; orders: number; items: number; avg: number; profit: number };
  daily: { day: string; revenue: number; orders: number }[];
  topProducts: { id: number; name: string; image: string; qty: number; revenue: number }[];
  byCashier: { id: number; name: string; orders: number; revenue: number }[];
  byMethod: { method: string; orders: number; revenue: number }[];
  byHour: { hour: number; orders: number }[];
  lowStock: { id: number; name: string; image: string; stock: number; sku: string }[];
  recent: Sale[];
};

export async function getDashboard(days: number): Promise<DashboardData> {
  // Periode berjalan: [hari ini - (days-1), hari ini]; periode pembanding: days sebelumnya.
  const today = `(now() at time zone 'Asia/Jakarta')::date`;
  const local = `(s.created_at at time zone 'Asia/Jakarta')::date`;
  const cur = `${local} > ${today} - $1::int`;
  const prev = `${local} > ${today} - 2 * $1::int and ${local} <= ${today} - $1::int`;

  const kpiSql = (range: string) => `
    select coalesce(sum(s.total), 0)::float as revenue,
           count(*)::int as orders,
           coalesce((select sum(si.qty) from sale_items si join sales s on s.id = si.sale_id where s.status = 'selesai' and ${range}), 0)::int as items,
           coalesce(avg(s.total), 0)::float as avg,
           coalesce((select sum(si.subtotal - si.qty * coalesce(p.cost, 0)) from sale_items si join sales s on s.id = si.sale_id
                     left join products p on p.id = si.product_id where s.status = 'selesai' and ${range}), 0)::float - coalesce(sum(s.discount), 0)::float as profit
    from sales s where s.status = 'selesai' and ${range}`;

  const [kpi, prevKpi, daily, topProducts, byCashier, byMethod, byHour, lowStock, recent] = await Promise.all([
    one(kpiSql(cur), [days]),
    one(kpiSql(prev), [days]),
    q(
      `select to_char(d, 'YYYY-MM-DD') as day,
              coalesce(sum(s.total), 0)::float as revenue, count(s.id)::int as orders
       from generate_series(${today} - ($1::int - 1), ${today}, interval '1 day') d
       left join sales s on ${local} = d::date and s.status = 'selesai'
       group by d order by d`,
      [days],
    ),
    q(
      `select p.id, p.name, ${IMAGE}, sum(si.qty)::int as qty, sum(si.subtotal)::float as revenue
       from sale_items si join sales s on s.id = si.sale_id join products p on p.id = si.product_id
       where s.status = 'selesai' and ${cur}
       group by p.id order by qty desc, revenue desc limit 6`,
      [days],
    ),
    q(
      `select u.id, u.name, count(s.id)::int as orders, coalesce(sum(s.total), 0)::float as revenue
       from users u left join sales s on s.cashier_id = u.id and s.status = 'selesai' and ${cur}
       where u.role = 'kasir' or s.id is not null
       group by u.id order by revenue desc`,
      [days],
    ),
    q(
      `select s.payment_method as method, count(*)::int as orders, sum(s.total)::float as revenue
       from sales s where s.status = 'selesai' and ${cur} group by 1 order by revenue desc`,
      [days],
    ),
    q(
      `select extract(hour from s.created_at at time zone 'Asia/Jakarta')::int as hour, count(*)::int as orders
       from sales s where s.status = 'selesai' and ${cur} group by 1 order by 1`,
      [days],
    ),
    q(`select p.id, p.name, ${IMAGE}, p.stock, p.sku from products p where p.is_active and p.stock <= 5 order by p.stock, p.name limit 8`),
    q<Sale>(
      `select ${SALE_COLS} from sales s join users u on u.id = s.cashier_id left join users v on v.id = s.voided_by
       order by s.created_at desc limit 6`,
    ),
  ]);

  return {
    days,
    kpi: kpi as DashboardData['kpi'],
    prev: prevKpi as DashboardData['prev'],
    daily: daily as DashboardData['daily'],
    topProducts: topProducts as DashboardData['topProducts'],
    byCashier: byCashier as DashboardData['byCashier'],
    byMethod: byMethod as DashboardData['byMethod'],
    byHour: byHour as DashboardData['byHour'],
    lowStock: lowStock as DashboardData['lowStock'],
    recent,
  };
}
