// Membuat tabel + mengisi data awal.
//   npm run db:setup              -> skema + user (password acak, tampil sekali) + kategori + produk
//   npm run db:setup -- --demo    -> + contoh transaksi 30 hari terakhir (untuk dashboard)
//   npm run db:clear-demo         -> hapus contoh transaksi
import { readFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Pool } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import { USERS, CATEGORIES, PRODUCTS } from './seed-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = new Set(process.argv.slice(2));

// 12 karakter acak (kriptografis), tanpa huruf/angka yang mirip seperti 0/O dan 1/l/I
function randomPassword(len = 12) {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += abc[randomInt(abc.length)];
  return s;
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum di-set. Salin .env.example menjadi .env.local lalu isi.');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = await pool.connect();

async function clearDemo() {
  const r = await db.query(`delete from sales where note = '__demo__'`);
  console.log(`✓ ${r.rowCount} contoh transaksi dihapus`);
}

try {
  if (args.has('--clear-demo')) {
    await clearDemo();
  } else {
    const schema = readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
    await db.query(schema);
    console.log('✓ Skema siap');

    // Akun baru mendapat password acak yang hanya ditampilkan sekali di sini.
    // Akun yang sudah ada tidak disentuh (password-nya tetap).
    const created = [];
    for (const u of USERS) {
      const password = randomPassword();
      const hash = await bcrypt.hash(password, 10);
      const r = await db.query(
        `insert into users (name, username, password_hash, role) values ($1,$2,$3,$4)
         on conflict (username) do nothing returning id`,
        [u.name, u.username, hash, u.role],
      );
      if (r.rowCount) created.push({ username: u.username, role: u.role, password });
    }
    if (created.length) {
      console.log(`✓ ${created.length} pengguna baru. Catat password berikut sekarang, tidak akan ditampilkan lagi:`);
      console.table(created);
    }
    if (created.length < USERS.length) {
      console.log(`✓ ${USERS.length - created.length} pengguna sudah ada, password-nya tidak diubah`);
    }

    for (const c of CATEGORIES) {
      await db.query(
        `insert into categories (name, slug, sort) values ($1,$2,$3) on conflict (slug) do nothing`,
        [c.name, c.slug, c.sort],
      );
    }
    const cats = Object.fromEntries(
      (await db.query('select id, slug from categories')).rows.map((r) => [r.slug, r.id]),
    );
    console.log(`✓ ${CATEGORIES.length} kategori`);

    for (const p of PRODUCTS) {
      await db.query(
        `insert into products (sku, name, edition, brand, category_id, price, cost, stock, size, material, color, condition, description, image)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         on conflict (sku) do nothing`,
        [p.sku, p.name, p.edition, p.brand, cats[p.cat], p.price, p.cost, p.stock, p.size, p.material, p.color, p.condition, p.description, p.image],
      );
    }
    console.log(`✓ ${PRODUCTS.length} produk`);

    // gambar bawaan lama (ilustrasi SVG flat) -> versi realistis (WebP)
    const moved = await db.query(
      `update products set image = regexp_replace(image, '\\.svg$', '.webp')
        where image ~ '^/products/[a-z-]+\\.svg$'`,
    );
    if (moved.rowCount) console.log(`✓ ${moved.rowCount} gambar produk diganti ke versi WebP`);

    await db.query(
      `update store_settings set store_name = 'KASIRA Streetwear', address = 'Jl. Braga No. 21, Bandung',
              phone = '0812-0000-2026', tax_rate = 11
        where id = 1 and store_name = 'KASIRA Store'`,
    );

    if (args.has('--demo')) {
      const { rows: [{ n }] } = await db.query(`select count(*)::int n from sales where note = '__demo__'`);
      if (n > 0) {
        console.log(`• Contoh transaksi sudah ada (${n}), dilewati`);
      } else {
        const cashiers = (await db.query(`select id from users where role = 'kasir' order by id`)).rows.map((r) => r.id);
        const prods = (await db.query('select id, name, price from products order by id')).rows;
        const methods = ['tunai', 'tunai', 'tunai', 'qris', 'qris', 'debit', 'transfer'];
        let count = 0;
        await db.query('begin');
        for (let d = 29; d >= 0; d--) {
          const perDay = 3 + Math.floor(Math.random() * 7) + (d % 7 === 0 || d % 7 === 6 ? 4 : 0);
          for (let i = 0; i < perDay; i++) {
            const hour = 10 + Math.floor(Math.random() * 11);
            const minute = Math.floor(Math.random() * 60);
            const lines = [];
            const nItems = 1 + Math.floor(Math.random() * 3);
            const used = new Set();
            for (let k = 0; k < nItems; k++) {
              const p = prods[Math.floor(Math.random() * prods.length)];
              if (used.has(p.id)) continue;
              used.add(p.id);
              const qty = Math.random() < 0.8 ? 1 : 2;
              lines.push({ ...p, qty });
            }
            const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
            const discount = Math.random() < 0.15 ? Math.round(subtotal * 0.1 / 1000) * 1000 : 0;
            const tax = Math.round((subtotal - discount) * 0.11);
            const total = subtotal - discount + tax;
            const method = methods[Math.floor(Math.random() * methods.length)];
            const paid = method === 'tunai' ? Math.ceil(total / 50000) * 50000 : total;
            const { rows: [sale] } = await db.query(
              `insert into sales (invoice_no, cashier_id, subtotal, discount, tax, total, payment_method, paid, change_amount, note, created_at)
               values (gen_invoice(), $1,$2,$3,$4,$5,$6,$7,$8,'__demo__',
                       least(((now() at time zone 'Asia/Jakarta')::date - $9::int + make_time($10, $11, 0)) at time zone 'Asia/Jakarta', now()))
               returning id`,
              [cashiers[count % cashiers.length], subtotal, discount, tax, total, method, paid, paid - total, d, hour, minute],
            );
            for (const l of lines) {
              await db.query(
                `insert into sale_items (sale_id, product_id, name, price, qty, subtotal) values ($1,$2,$3,$4,$5,$6)`,
                [sale.id, l.id, l.name, l.price, l.qty, l.price * l.qty],
              );
            }
            count++;
          }
        }
        await db.query('commit');
        console.log(`✓ ${count} contoh transaksi (catatan "__demo__", hapus dengan npm run db:clear-demo)`);
      }
    }
  }
} catch (err) {
  try { await db.query('rollback'); } catch {}
  console.error('✗ Gagal:', err.message);
  process.exitCode = 1;
} finally {
  db.release();
  await pool.end();
}
