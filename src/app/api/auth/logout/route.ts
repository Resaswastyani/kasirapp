import { NextResponse } from 'next/server';
import { getUser, logActivity } from '@/lib/auth';
import { SESSION_COOKIE } from '@/lib/session';

/** Dipakai saat sesi tidak valid lagi (mis. akun dinonaktifkan): hapus cookie lalu ke /login. */
export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL('/login', req.url));
  res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}

export async function POST() {
  const u = await getUser().catch(() => null);
  if (u) await logActivity(u.uid, 'logout', 'Keluar dari aplikasi');
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}
