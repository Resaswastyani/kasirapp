import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { api, logActivity, readJson, requireUser } from '@/lib/auth';
import { can } from '@/lib/roles';
import { listProducts } from '@/lib/queries';
import { nextSku } from '@/lib/sku';
import { parseProduct } from './schema';

export const GET = api(async (req: Request) => {
  const me = await requireUser();
  const all = new URL(req.url).searchParams.get('all') === '1' && can(me.role, 'manageProducts');
  return NextResponse.json({ products: await listProducts({ includeInactive: all }) });
});

export const POST = api(async (req: Request) => {
  const me = await requireUser('manageProducts');
  const p = parseProduct(await readJson(req));
  const auto = !p.sku;
  // SKU otomatis bisa bentrok bila dua produk disimpan bersamaan: coba lagi dengan nomor berikutnya.
  for (let attempt = 0; ; attempt++) {
    const sku = auto ? await nextSku(p.category_id) : p.sku;
    try {
      const row = await one<{ id: number }>(
        `insert into products (sku, name, edition, brand, category_id, price, cost, stock, size, material, color, condition, description, image, is_active)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
        [sku, p.name, p.edition, p.brand, p.category_id, p.price, p.cost, p.stock, p.size, p.material, p.color, p.condition, p.description, p.image, p.is_active],
      );
      await logActivity(me.uid, 'produk_tambah', `${p.name} (${sku})`);
      return NextResponse.json({ id: row!.id, sku }, { status: 201 });
    } catch (e) {
      if (auto && attempt < 3 && (e as { code?: string }).code === '23505') continue;
      throw e;
    }
  }
});
