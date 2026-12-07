import { NextResponse } from 'next/server';
import { one, q } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { productSchema } from '../schema';

type Ctx = { params: Promise<{ id: string }> };

const FIELDS = ['sku', 'name', 'edition', 'brand', 'category_id', 'price', 'cost', 'stock', 'size', 'material', 'color', 'condition', 'description', 'image', 'is_active'] as const;

export const PATCH = api(async (req: Request, ctx: Ctx) => {
  const me = await requireUser('manageProducts');
  const id = Number((await ctx.params).id);
  const r = productSchema.partial().safeParse(await readJson(req));
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? 'Data produk tidak valid');

  const before = await one<{ name: string; stock: number }>('select name, stock from products where id = $1', [id]);
  if (!before) throw new HttpError(404, 'Produk tidak ditemukan');

  const sets: string[] = [];
  const params: unknown[] = [];
  for (const f of FIELDS) {
    if (r.data[f] !== undefined) {
      params.push(r.data[f]);
      sets.push(`${f} = $${params.length}`);
    }
  }
  if (!sets.length) return NextResponse.json({ ok: true });
  params.push(id);
  await q(`update products set ${sets.join(', ')}, updated_at = now() where id = $${params.length}`, params);

  const detail =
    r.data.stock !== undefined && r.data.stock !== before.stock && sets.length === 1
      ? `Stok ${before.name}: ${before.stock} → ${r.data.stock}`
      : `${r.data.name ?? before.name}`;
  await logActivity(me.uid, r.data.stock !== undefined && sets.length === 1 ? 'stok_ubah' : 'produk_ubah', detail);
  return NextResponse.json({ ok: true });
});

export const DELETE = api(async (_req: Request, ctx: Ctx) => {
  const me = await requireUser('manageProducts');
  const id = Number((await ctx.params).id);
  const p = await one<{ name: string; used: boolean }>(
    'select name, exists(select 1 from sale_items where product_id = $1) as used from products where id = $1',
    [id],
  );
  if (!p) throw new HttpError(404, 'Produk tidak ditemukan');

  if (p.used) {
    // Pernah terjual -> arsipkan agar riwayat transaksi tetap utuh.
    await q('update products set is_active = false, updated_at = now() where id = $1', [id]);
    await logActivity(me.uid, 'produk_arsip', p.name);
    return NextResponse.json({ ok: true, archived: true });
  }
  await q('delete from products where id = $1', [id]);
  await logActivity(me.uid, 'produk_hapus', p.name);
  return NextResponse.json({ ok: true, archived: false });
});
