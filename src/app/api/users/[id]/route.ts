import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { one, q } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { manageableRoles, ROLE_LABEL, ROLES, type Role } from '@/lib/roles';

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80).optional(),
  role: z.enum(ROLES).optional(),
  is_active: z.boolean().optional(),
  password: z.string().min(6, 'Password minimal 6 karakter').max(100).optional(),
});

async function loadTarget(meRole: Role, meId: number, id: number) {
  const target = await one<{ id: number; name: string; role: Role }>('select id, name, role from users where id = $1', [id]);
  if (!target) throw new HttpError(404, 'Pengguna tidak ditemukan');
  if (target.id !== meId && !manageableRoles(meRole).includes(target.role)) {
    throw new HttpError(403, `Anda tidak bisa mengubah akun ${ROLE_LABEL[target.role]}`);
  }
  return target;
}

export const PATCH = api(async (req: Request, ctx: Ctx) => {
  const me = await requireUser('manageUsers');
  const id = Number((await ctx.params).id);
  const r = patchSchema.safeParse(await readJson(req));
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? 'Data tidak valid');
  const d = r.data;
  const target = await loadTarget(me.role, me.uid, id);

  if (target.id === me.uid && (d.role !== undefined || d.is_active === false)) {
    throw new HttpError(400, 'Anda tidak bisa mengubah role atau menonaktifkan akun sendiri');
  }
  if (d.role && !manageableRoles(me.role).includes(d.role)) {
    throw new HttpError(403, `Anda tidak bisa menjadikan akun sebagai ${ROLE_LABEL[d.role]}`);
  }
  if (target.role === 'super_admin' && (d.role && d.role !== 'super_admin' || d.is_active === false)) {
    const { n } = (await one<{ n: number }>(`select count(*)::int n from users where role = 'super_admin' and is_active`))!;
    if (n <= 1) throw new HttpError(400, 'Minimal harus ada satu Super Admin aktif');
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  const set = (col: string, v: unknown) => {
    params.push(v);
    sets.push(`${col} = $${params.length}`);
  };
  if (d.name !== undefined) set('name', d.name);
  if (d.role !== undefined) set('role', d.role);
  if (d.is_active !== undefined) set('is_active', d.is_active);
  if (d.password !== undefined) set('password_hash', await bcrypt.hash(d.password, 10));
  if (!sets.length) return NextResponse.json({ ok: true });
  params.push(id);
  await q(`update users set ${sets.join(', ')} where id = $${params.length}`, params);

  const what = [
    d.name !== undefined && 'nama',
    d.role !== undefined && `role → ${ROLE_LABEL[d.role]}`,
    d.is_active !== undefined && (d.is_active ? 'diaktifkan' : 'dinonaktifkan'),
    d.password !== undefined && 'reset password',
  ].filter(Boolean).join(', ');
  await logActivity(me.uid, 'pengguna_ubah', `${target.name}: ${what}`);
  return NextResponse.json({ ok: true });
});

export const DELETE = api(async (_req: Request, ctx: Ctx) => {
  const me = await requireUser('manageUsers');
  const id = Number((await ctx.params).id);
  const target = await loadTarget(me.role, me.uid, id);
  if (target.id === me.uid) throw new HttpError(400, 'Anda tidak bisa menghapus akun sendiri');

  const used = await one<{ used: boolean }>('select exists(select 1 from sales where cashier_id = $1 or voided_by = $1) as used', [id]);
  if (used?.used) {
    await q('update users set is_active = false where id = $1', [id]);
    await logActivity(me.uid, 'pengguna_nonaktif', `${target.name} (punya riwayat transaksi, dinonaktifkan)`);
    return NextResponse.json({ ok: true, deactivated: true });
  }
  await q('delete from users where id = $1', [id]);
  await logActivity(me.uid, 'pengguna_hapus', target.name);
  return NextResponse.json({ ok: true, deactivated: false });
});
