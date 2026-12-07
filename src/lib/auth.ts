import 'server-only';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { one, q } from './db';
import { SESSION_COOKIE, verifySession, type Session } from './session';
import { can, type Permission, type Role } from './roles';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Sesi dari cookie + validasi ke database (user masih aktif, role terbaru). */
export async function getUser(): Promise<Session | null> {
  const store = await cookies();
  const s = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const u = await one<{ id: number; name: string; username: string; role: Role; is_active: boolean }>(
    'select id, name, username, role, is_active from users where id = $1',
    [s.uid],
  );
  if (!u || !u.is_active) return null;
  return { uid: u.id, name: u.name, username: u.username, role: u.role };
}

export async function requireUser(perm?: Permission): Promise<Session> {
  const u = await getUser();
  if (!u) throw new HttpError(401, 'Sesi berakhir, silakan login kembali');
  if (perm && !can(u.role, perm)) throw new HttpError(403, 'Anda tidak punya akses untuk aksi ini');
  return u;
}

export async function logActivity(userId: number | null, action: string, detail = '') {
  try {
    await q('insert into activity_logs (user_id, action, detail) values ($1, $2, $3)', [userId, action, detail]);
  } catch {
    // log tidak boleh menggagalkan aksi utama
  }
}

/** Bungkus route handler: ubah error jadi respons JSON yang rapi. */
export function api<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err: unknown) {
      if (err instanceof HttpError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      const e = err as { code?: string; message?: string };
      // RAISE EXCEPTION dari fungsi PL/pgSQL -> pesan untuk pengguna
      if (e?.code === 'P0001') return NextResponse.json({ error: e.message }, { status: 400 });
      if (e?.code === '23505') return NextResponse.json({ error: 'Data sudah ada (duplikat)' }, { status: 409 });
      if (e?.code === '23503') return NextResponse.json({ error: 'Data masih dipakai di tempat lain' }, { status: 409 });
      if (e?.code === '23514') return NextResponse.json({ error: 'Nilai tidak valid' }, { status: 400 });
      console.error(err);
      return NextResponse.json({ error: 'Terjadi kesalahan pada server' }, { status: 500 });
    }
  };
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Format data tidak valid');
  }
}
