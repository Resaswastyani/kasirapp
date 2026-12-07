import { NextResponse } from 'next/server';
import { api, requireUser } from '@/lib/auth';
import { nextSku } from '@/lib/sku';

/** Usulan SKU berikutnya untuk kategori tertentu (dipakai form tambah produk). */
export const GET = api(async (req: Request) => {
  await requireUser('manageProducts');
  const c = Number(new URL(req.url).searchParams.get('category'));
  return NextResponse.json({ sku: await nextSku(Number.isInteger(c) && c > 0 ? c : null) });
});
