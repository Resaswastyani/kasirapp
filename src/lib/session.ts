// Token sesi (JWT HS256) — aman dipakai di Edge middleware maupun Node.
import { SignJWT, jwtVerify } from 'jose';
import type { Role } from './roles';

export const SESSION_COOKIE = 'kasira_session';
export const SESSION_HOURS = 12;

export type Session = {
  uid: number;
  name: string;
  username: string;
  role: Role;
};

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET wajib di-set di environment produksi');
    }
    return new TextEncoder().encode('kasira-dev-only-secret-ganti-di-produksi');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(s: Session): Promise<string> {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
}

export async function verifySession(token?: string | null): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (typeof payload.uid !== 'number' || typeof payload.role !== 'string') return null;
    return {
      uid: payload.uid,
      name: String(payload.name ?? ''),
      username: String(payload.username ?? ''),
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}
