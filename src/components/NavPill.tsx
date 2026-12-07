'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import { useApp, useCart, useToast } from './providers';
import { navFor, ROLE_LABEL } from '@/lib/roles';
import { initials } from '@/lib/format';
import { Modal } from './ui/Modal';
import { Logo } from './Logo';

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
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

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
      className="relative grid h-9 w-9 place-items-center rounded-full text-ink transition hover:bg-black/5 hover:text-accent lg:h-8 lg:w-8"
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
          className="group order-last grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/5 lg:hidden"
        >
          <span className="flex flex-col items-end gap-[3.5px]">
            <span className="block h-[1.6px] w-4 rounded-full bg-ink" />
            <span className="block h-[1.6px] w-4 rounded-full bg-ink" />
            <span className="block h-[1.6px] w-2.5 rounded-full bg-ink transition-[width] duration-300 group-hover:w-4" />
          </span>
        </button>
        {cartBtn}
        <div ref={profileRef} className="relative ml-0.5 hidden lg:block">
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

      {/* menu samping (mobile/tablet) */}
      <AnimatePresence>
        {menu && (
          <div key="drawer" className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.div
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setMenu(false)}
            />
            <motion.aside
              className="absolute right-0 top-0 flex h-full w-[min(320px,86vw)] flex-col bg-paper shadow-[-24px_0_60px_-30px_rgba(0,0,0,.45)]"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 42 }}
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <Logo tagline={false} className="w-[100px]" />
                <button
                  onClick={() => setMenu(false)}
                  aria-label="Tutup menu"
                  className="grid h-9 w-9 place-items-center rounded-full text-ink-2 transition hover:bg-black/5 hover:text-ink"
                >
                  <Icon d={ICONS.close} />
                </button>
              </div>

              <div className="flex items-center gap-3 px-5 py-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">
                  {initials(user.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold leading-tight">{user.name}</p>
                  <p className="truncate text-[12px] text-muted">
                    @{user.username} · <span className="text-accent">{ROLE_LABEL[user.role]}</span>
                  </p>
                </div>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 pb-3" aria-label="Navigasi utama">
                <p className="label px-3 pb-1.5 text-muted">menu</p>
                <ul className="flex flex-col gap-0.5">
                  {items.map((n, i) => {
                    const active = isActive(pathname, n.href);
                    return (
                      <motion.li
                        key={n.href}
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.08 + i * 0.03, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <Link
                          href={n.href}
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors ${
                            active ? 'bg-accent/10 text-accent' : 'text-ink hover:bg-black/5'
                          }`}
                        >
                          <Icon d={ICONS[n.href] ?? ICONS['/']} />
                          <span className="capitalize">{n.label}</span>
                          {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" />}
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>

              <div className="flex flex-col gap-0.5 border-t border-line p-3">
                <button onClick={openCart} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-ink transition-colors hover:bg-black/5">
                  <BagIcon size={18} />
                  Keranjang
                  {cart.count > 0 && (
                    <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white tabular">
                      {cart.count}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => { setPwOpen(true); setMenu(false); }}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-ink transition-colors hover:bg-black/5"
                >
                  <Icon d={ICONS.key} />
                  Ganti password
                </button>
                <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-accent transition-colors hover:bg-accent/10">
                  <Icon d={ICONS.logout} />
                  Keluar
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <PasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}

/* ikon garis 24×24 untuk menu samping */
const ICONS: Record<string, string> = {
  '/': 'M3 10.5h18V20H3zM6 10.5V5h9v5.5M7 14h2M11 14h2M15 14h2M7 17h10',
  '/dashboard': 'M4 20V11M10 20V5M16 20v-6M21 20H3',
  '/transaksi': 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  '/produk': 'M3 7.5 12 3l9 4.5-9 4.5zM3 7.5v9L12 21l9-4.5v-9M12 12v9',
  '/pengguna': 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.7a3.5 3.5 0 0 1 0 6.6M18.4 14.8c1.7.8 2.7 2.5 3.1 5.2',
  '/pengaturan': 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  '/aktivitas': 'M3 12h4l3-7 4 14 3-7h4',
  key: 'M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM10.9 12.1 20 3M16.5 6.5l3 3M13.8 9.2l2 2',
  logout: 'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 17l-5-5 5-5M5 12h11',
  close: 'M6 6l12 12M18 6 6 18',
};

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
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
