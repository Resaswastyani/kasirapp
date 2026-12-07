'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import type { UserRow } from '@/lib/types';
import { ROLE_LABEL, ROLES, type Role } from '@/lib/roles';
import { initials, relative } from '@/lib/format';
import { Modal } from '../ui/Modal';
import { useToast } from '../providers';

const ROLE_DESC: Record<Role, string> = {
  super_admin: 'Akses penuh sistem: semua menu, semua akun, pengaturan, log aktivitas.',
  owner: 'Pemilik toko: dashboard, laporan, produk, kelola manager & kasir, pengaturan toko.',
  manager: 'Operasional: dashboard, semua transaksi & void, kelola produk dan stok.',
  kasir: 'Melayani penjualan di layar kasir dan melihat transaksinya sendiri.',
};

const ROLE_TONE: Record<Role, string> = {
  super_admin: 'bg-ink text-white',
  owner: 'bg-accent text-white',
  manager: 'bg-white text-ink',
  kasir: 'bg-black/[0.07] text-ink',
};

export function UsersView({ users, meId, manageable }: { users: UserRow[]; meId: number; manageable: Role[] }) {
  const router = useRouter();
  const toast = useToast();
  const [edit, setEdit] = useState<UserRow | 'new' | null>(null);

  async function toggle(u: UserRow) {
    const res = await fetch(`/api/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error, 'err');
    toast(`${u.name} ${u.is_active ? 'dinonaktifkan' : 'diaktifkan'}`, 'ok');
    router.refresh();
  }

  return (
    <div>
      <div className="fade-up mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" style={{ animationDelay: '.12s' }}>
        {ROLES.map((r) => (
          <div key={r} className="card p-4">
            <div className="flex items-center justify-between">
              <span className={`chip ${ROLE_TONE[r]}`}>{ROLE_LABEL[r]}</span>
              <span className="display text-[28px] tabular">{users.filter((u) => u.role === r).length}</span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-2">{ROLE_DESC[r]}</p>
          </div>
        ))}
      </div>

      <div className="fade-up mb-3 flex items-center justify-between gap-3" style={{ animationDelay: '.2s' }}>
        <h2 className="label">Semua akun</h2>
        {manageable.length > 0 && <button onClick={() => setEdit('new')} className="btn btn-accent">+ tambah pengguna</button>}
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {users.map((u, i) => {
          const canEdit = u.id === meId || manageable.includes(u.role);
          return (
            <motion.div
              key={u.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 + i * 0.04, type: 'spring', stiffness: 300, damping: 30 }}
              className={`card flex flex-col p-4 ${u.is_active ? '' : 'opacity-55'}`}
            >
              <div className="flex items-center gap-3">
              <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-[13px] font-bold ${u.role === 'kasir' ? 'bg-accent text-white' : 'bg-ink text-white'}`}>
                {initials(u.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[14px] font-semibold sm:text-[13px]">{u.name}</p>
                  {u.id === meId && <span className="text-[10px] text-muted">(anda)</span>}
                </div>
                <p className="truncate text-[12px] text-muted sm:text-[11px]">@{u.username} · login {relative(u.last_login_at)}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className={`chip ${ROLE_TONE[u.role]}`}>{ROLE_LABEL[u.role]}</span>
                  {!u.is_active && <span className="chip bg-accent/12 text-accent">nonaktif</span>}
                </div>
              </div>
              </div>
              {canEdit && (
                <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-line pt-3">
                  {u.id !== meId && (
                    <button onClick={() => toggle(u)} className={`btn btn-sm ${u.is_active ? 'text-muted hover:bg-accent/10 hover:text-accent' : 'btn-ghost'}`}>
                      {u.is_active ? 'nonaktifkan' : 'aktifkan'}
                    </button>
                  )}
                  <button onClick={() => setEdit(u)} className="btn btn-sm btn-ghost">ubah</button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <UserForm
        open={edit !== null}
        user={edit === 'new' ? null : edit}
        isMe={edit !== null && edit !== 'new' && edit.id === meId}
        manageable={manageable}
        onClose={() => setEdit(null)}
        onSaved={() => { setEdit(null); router.refresh(); }}
      />
    </div>
  );
}

function UserForm({
  open, user, isMe, manageable, onClose, onSaved,
}: {
  open: boolean; user: UserRow | null; isMe: boolean; manageable: Role[]; onClose: () => void; onSaved: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { name: f.get('name') };
    if (!user) {
      body.username = f.get('username');
      body.password = f.get('password');
      body.role = f.get('role');
    } else {
      if (!isMe) body.role = f.get('role');
      if (f.get('password')) body.password = f.get('password');
    }
    setBusy(true);
    setErr('');
    const res = await fetch(user ? `/api/users/${user.id}` : '/api/users', {
      method: user ? 'PATCH' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(data.error);
    toast(user ? 'Pengguna diperbarui' : 'Pengguna ditambahkan', 'ok');
    onSaved();
  }

  const roles = user && !manageable.includes(user.role) ? [user.role] : manageable;

  return (
    <Modal open={open} onClose={onClose} title={user ? 'Ubah pengguna' : 'Pengguna baru'} width={460}>
      <form key={user?.id ?? 'new'} onSubmit={submit} className="flex flex-col gap-3">
        <label className="field"><span>Nama lengkap</span><input name="name" defaultValue={user?.name} required minLength={2} className="input" /></label>
        <label className="field"><span>Username</span>
          <input name="username" defaultValue={user?.username} disabled={!!user} required minLength={3} pattern="[a-z0-9._\-]+" className="input lowercase" placeholder="mis. kasir3" />
        </label>
        <label className="field"><span>{user ? 'Reset password (kosongkan jika tidak diubah)' : 'Password awal'}</span>
          <input name="password" type="password" required={!user} minLength={6} className="input" autoComplete="new-password" />
        </label>
        <label className="field"><span>Role</span>
          <select name="role" defaultValue={user?.role ?? 'kasir'} disabled={isMe} className="input">
            {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        {isMe && <p className="text-[11px] text-muted">Role akun sendiri tidak bisa diubah.</p>}
        {err && <p className="text-[12px] text-accent">{err}</p>}
        <button disabled={busy} className="btn btn-accent btn-lg mt-2">{busy ? 'menyimpan…' : user ? 'simpan' : 'buat akun'}</button>
      </form>
    </Modal>
  );
}
