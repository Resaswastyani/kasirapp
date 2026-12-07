import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { listCategories } from '@/lib/queries';

export const GET = api(async () => {
  await requireUser();
  return NextResponse.json({ categories: await listCategories() });
});

export const POST = api(async (req: Request) => {
  const me = await requireUser('manageProducts');
  const { name } = await readJson<{ name?: string }>(req);
  const n = String(name ?? '').trim();
  if (!n) throw new HttpError(400, 'Nama kategori wajib diisi');
  const slug = n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const row = await one(
    `insert into categories (name, slug, sort) values ($1, $2, (select coalesce(max(sort), 0) + 1 from categories))
     returning id, name, slug, sort`,
    [n, slug],
  );
  await logActivity(me.uid, 'kategori_tambah', n);
  return NextResponse.json({ category: row }, { status: 201 });
});
