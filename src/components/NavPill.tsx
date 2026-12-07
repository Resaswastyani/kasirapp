'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import { useApp, useCart, useToast } from './providers';
import { navFor, ROLE_LABEL } from '@/lib/roles';
import { initials } from '@/lib/format';
import { Modal } from './ui/Modal';

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}

export function NavPill() {
  const { user } = useApp();
  const cart = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const items = navFor(user.role);
  const [menu, setMenu] = useState(false);
  const [profile, setProfile] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const controls = useAnimationControls();
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cart.bump) controls.start({ scale: [1, 1.35, 1], transition: { duration: 0.45, ease: [0.34, 1.56, 0.64, 1] } });
  }, [cart.bump, controls]);

  useEffect(() => setMenu(false), [pathname]);

  useEffect(() => {
    if (!profile) return;
    const h = (e: MouseEvent) => !profileRef.current?.contains(e.target as Node) && setProfile(false);
    window.addEventListener('pointerdown', h);
    return () => window.removeEventListener('pointerdown', h);
  }, [profile]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast('Sampai jumpa!', 'ok');
    router.replace('/login');
    router.refresh();
  }

  const openCart = () => {
    cart.setOpen(true);
    setMenu(false);
  };

  const cartBtn = (
    <button
      id="nav-cart"
      onClick={openCart}
      aria-label={`Keranjang, ${cart.count} barang`}
      title="Keranjang"
      className="relative grid h-8 w-8 place-items-center rounded-full text-ink transition hover:bg-black/5 hover:text-accent"
    >
      <motion.span animate={controls} className="grid">
        <BagIcon />
      </motion.span>
      <AnimatePresence>
        {cart.count > 0 && (
          <motion.span
            key="n"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ type: 'spring', stiffness: 600, damping: 28 }}
            className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold leading-none text-white tabular"
          >
            {cart.count > 99 ? '99+' : cart.count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );

  return (
    <>
      <motion.nav
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        className="pill fixed right-3 top-3 z-[55] flex items-center gap-0.5 px-1 py-0.5 sm:right-5 sm:top-5 lg:px-1.5"
      >
        {/* desktop */}
        <div className="hidden items-center gap-0.5 lg:flex">
          {items.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`relative px-2 py-1 text-[11px] font-semibold transition-colors ${
                isActive(pathname, n.href) ? 'text-accent' : 'text-ink hover:text-accent'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </div>
        {/* mobile/tablet */}
        <button
          onClick={() => setMenu(true)}
          aria-label="Buka menu"
          aria-expanded={menu}
          className="group grid h-8 w-8 place-items-center rounded-full transition hover:bg-black/5 lg:hidden"
        >
          <span className="flex flex-col items-end gap-[3.5px]">
            <span className="block h-[1.6px] w-4 rounded-full bg-ink" />
            <span className="block h-[1.6px] w-4 rounded-full bg-ink" />
            <span className="block h-[1.6px] w-2.5 rounded-full bg-ink transition-[width] duration-300 group-hover:w-4" />
          </span>
        </button>
        {cartBtn}
        <div ref={profileRef} className="relative ml-0.5">
          <button
            onClick={() => setProfile((v) => !v)}
            className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[9px] font-bold text-white transition hover:bg-accent"
            aria-label="Profil"
          >
            {initials(user.name)}
          </button>
          <AnimatePresence>
            {profile && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                className="absolute right-0 top-9 w-56 origin-top-right rounded-xl bg-paper p-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,.4)]"
              >
                <div className="px-2.5 pb-2 pt-1.5">
                  <p className="text-[13px] font-semibold leading-tight">{user.name}</p>
                  <p className="text-[11px] text-muted">
                    @{user.username} · <span className="text-accent">{ROLE_LABEL[user.role]}</span>
                  </p>
                </div>
                <div className="my-1 h-px bg-line" />
                <button onClick={() => { setPwOpen(true); setProfile(false); }} className="w-full rounded-lg px-2.5 py-2 text-left text-[12px] transition hover:bg-black/5">
                  Ganti password
                </button>
                <button onClick={logout} className="w-full rounded-lg px-2.5 py-2 text-left text-[12px] text-accent transition hover:bg-accent/10">
                  Keluar
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.nav>

      {/* menu layar penuh (mobile/tablet) */}
      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-[80] flex flex-col bg-accent p-5 text-ink lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center justify-between">
              <span className="label">{ROLE_LABEL[user.role]} · {user.name}</span>
              <button onClick={() => setMenu(false)} aria-label="Tutup menu" className="grid h-9 w-9 place-items-center rounded-full bg-black/10 text-xl">
                ×
              </button>
            </div>
            <nav className="mt-auto flex flex-col gap-1 pb-6">
              {items.map((n, i) => (
                <span key={n.href} className="block overflow-hidden">
                  <motion.span
                    className="block"
                    initial={{ y: '110%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.25 + i * 0.05 }}
                  >
                    <Link
                      href={n.href}
                      className={`display block text-[13vw] sm:text-[9vw] ${isActive(pathname, n.href) ? 'text-white' : 'text-ink'}`}
                    >
                      {n.label}
                    </Link>
                  </motion.span>
                </span>
              ))}
            </nav>
            <div className="flex gap-2">
              <button onClick={openCart} className="btn btn-ink flex-1 gap-2"><BagIcon size={15} /> keranjang ({cart.count})</button>
              <button onClick={logout} className="btn bg-black/10 flex-1">keluar</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}

function BagIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 8h13l-1 12.5h-11z" />
      <path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" />
    </svg>
  );
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get('next') !== f.get('confirm')) return setErr('Konfirmasi password tidak sama');
    setBusy(true);
    setErr('');
    const res = await fetch('/api/account/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ current: f.get('current'), next: f.get('next') }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(data.error);
    toast('Password berhasil diganti', 'ok');
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Ganti password" width={420}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="field"><span>Password lama</span><input name="current" type="password" required className="input" autoComplete="current-password" /></label>
        <label className="field"><span>Password baru</span><input name="next" type="password" required minLength={6} className="input" autoComplete="new-password" /></label>
        <label className="field"><span>Ulangi password baru</span><input name="confirm" type="password" required minLength={6} className="input" autoComplete="new-password" /></label>
        {err && <p className="text-[12px] text-accent">{err}</p>}
        <button disabled={busy} className="btn btn-accent btn-lg mt-2">{busy ? 'Menyimpan…' : 'Simpan password'}</button>
      </form>
    </Modal>
  );
}
