import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { one } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { manageableRoles, ROLE_LABEL, ROLES } from '@/lib/roles';
import { listUsers } from '@/lib/queries';

const createSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username minimal 3 karakter')
    .max(30)
    .regex(/^[a-z0-9._-]+$/, 'Username hanya huruf kecil, angka, titik, strip'),
  password: z.string().min(6, 'Password minimal 6 karakter').max(100),
  role: z.enum(ROLES),
});

export const GET = api(async () => {
  await requireUser('manageUsers');
  return NextResponse.json({ users: await listUsers() });
});

export const POST = api(async (req: Request) => {
  const me = await requireUser('manageUsers');
  const r = createSchema.safeParse(await readJson(req));
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? 'Data pengguna tidak valid');
  const d = r.data;
  if (!manageableRoles(me.role).includes(d.role)) {
    throw new HttpError(403, `Anda tidak bisa membuat akun ${ROLE_LABEL[d.role]}`);
  }
  const row = await one<{ id: number }>(
    'insert into users (name, username, password_hash, role) values ($1, $2, $3, $4) returning id',
    [d.name, d.username, await bcrypt.hash(d.password, 10), d.role],
  );
  await logActivity(me.uid, 'pengguna_tambah', `${d.name} (@${d.username}) sebagai ${ROLE_LABEL[d.role]}`);
  return NextResponse.json({ id: row!.id }, { status: 201 });
});
