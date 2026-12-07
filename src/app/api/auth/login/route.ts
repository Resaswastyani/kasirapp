import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { one, q } from '@/lib/db';
import { api, HttpError, logActivity, readJson } from '@/lib/auth';
import { SESSION_COOKIE, SESSION_HOURS, signSession } from '@/lib/session';
import { homeFor, type Role } from '@/lib/roles';

// Pembatas percobaan login sederhana (per instance server).
const attempts = new Map<string, { n: number; until: number }>();

export const POST = api(async (req: Request) => {
  const body = await readJson<{ username?: string; password?: string }>(req);
  const username = String(body.username ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  if (!username || !password) throw new HttpError(400, 'Username dan password wajib diisi');

  const key = username;
  const a = attempts.get(key);
  if (a && a.until > Date.now()) {
    const secs = Math.ceil((a.until - Date.now()) / 1000);
    throw new HttpError(429, `Terlalu banyak percobaan. Coba lagi dalam ${secs} detik`);
  }

  const user = await one<{ id: number; name: string; username: string; role: Role; password_hash: string; is_active: boolean }>(
    'select id, name, username, role, password_hash, is_active from users where lower(username) = $1',
    [username],
  );

  const ok = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!user || !ok) {
    const n = (a?.n ?? 0) + 1;
    attempts.set(key, { n, until: n >= 5 ? Date.now() + 60_000 : 0 });
    await new Promise((r) => setTimeout(r, 350));
    throw new HttpError(401, 'Username atau password salah');
  }
  if (!user.is_active) throw new HttpError(403, 'Akun ini dinonaktifkan. Hubungi owner/admin');
  attempts.delete(key);

  const token = await signSession({ uid: user.id, name: user.name, username: user.username, role: user.role });
  await q('update users set last_login_at = now() where id = $1', [user.id]);
  await logActivity(user.id, 'login', 'Masuk ke aplikasi');

  const res = NextResponse.json({ ok: true, redirect: homeFor(user.role) });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
  return res;
});
