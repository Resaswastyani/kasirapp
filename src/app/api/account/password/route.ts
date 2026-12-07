import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { one, q } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';

export const POST = api(async (req: Request) => {
  const me = await requireUser();
  const { current, next } = await readJson<{ current?: string; next?: string }>(req);
  if (!current || !next) throw new HttpError(400, 'Lengkapi password lama dan baru');
  if (next.length < 6) throw new HttpError(400, 'Password baru minimal 6 karakter');

  const u = await one<{ password_hash: string }>('select password_hash from users where id = $1', [me.uid]);
  if (!u || !(await bcrypt.compare(current, u.password_hash))) throw new HttpError(400, 'Password lama salah');

  await q('update users set password_hash = $1 where id = $2', [await bcrypt.hash(next, 10), me.uid]);
  await logActivity(me.uid, 'ganti_password', 'Mengganti password sendiri');
  return NextResponse.json({ ok: true });
});
