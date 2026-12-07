'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useAnimationControls } from 'motion/react';
import { Logo } from '@/components/Logo';

const ART = [
  'kaos-senja', 'trail-jamur', 'fleece-teal', 'wrap-samudra', 'rugby-lawang', 'hoodie-bata',
  'chelsea-lumut', 'kargo-marun', 'cateye-anggur', 'topi-zaitun', 'jeans-pudar', 'beanie-jingga',
  'runner-abu', 'tote-pasar', 'kotak-jelaga', 'bomber-zaitun', 'jam-kapsul', 'kaos-malam',
];

export function LoginView({ next }: { next?: string }) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const shake = useAnimationControls();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal masuk');
      router.replace(next ?? data.redirect);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
      shake.start({ x: [0, -10, 9, -6, 4, 0], transition: { duration: 0.45 } });
    }
  }

  // grid produk periodik (6 kolom × 3 baris) yang diulang & digeser perlahan tanpa sambungan
  const cells: { a: string; key: string; d: number }[] = [];
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 12; c++) cells.push({ a: ART[(r * 6 + (c % 6)) % ART.length]!, key: `${r}-${c}`, d: ((r * 5 + c * 3) % 12) * 0.05 });

  return (
    <main className="relative min-h-dvh overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="login-drift absolute left-0 top-0 grid grid-cols-[repeat(12,var(--cell))]">
          {cells.map(({ a, key, d }) => (
            <div key={key} className="grid place-items-center" style={{ width: 'var(--cell)', height: 'var(--cell)' }}>
              { }
              <motion.img
                src={`/products/${a}.webp`}
                alt=""
                className="w-[62%] object-contain"
                initial={{ opacity: 0, scale: 0.8, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.1 + d }}
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(215,215,214,.92)_0%,rgba(215,215,214,.55)_45%,rgba(215,215,214,0)_75%)]" />
      </div>

      <div className="relative z-10 flex min-h-dvh items-center justify-center p-4">
        <motion.div
          animate={shake}
          className="w-full max-w-[380px]"
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
            className="pill rounded-[22px] px-6 pb-6 pt-7 sm:px-8 sm:pb-8 sm:pt-9"
          >
            <Logo className="mx-auto w-[200px]" />

            <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
              <label className="field">
                <span>Username</span>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoFocus
                  required
                  className="input"
                  placeholder="mis. kasir1"
                />
              </label>
              <label className="field">
                <span>Password</span>
                <div className="relative">
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    className="input pr-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
                    aria-pressed={show}
                    title={show ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-black/5 hover:text-ink"
                  >
                    <EyeIcon off={show} />
                  </button>
                </div>
              </label>

              <motion.p
                initial={false}
                animate={{ height: err ? 'auto' : 0, opacity: err ? 1 : 0 }}
                className="overflow-hidden text-[12px] text-accent"
              >
                {err}
              </motion.p>

              <button disabled={busy} className="btn btn-accent btn-lg mt-1 w-full justify-between">
                <span>{busy ? 'memeriksa…' : 'masuk'}</span>
                <motion.span animate={{ x: busy ? 4 : 0 }} transition={{ repeat: busy ? Infinity : 0, repeatType: 'reverse', duration: 0.4 }}>
                  →
                </motion.span>
              </button>
            </form>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-4 text-center text-[10px] uppercase tracking-[0.18em] text-ink/40"
          >
            super admin · owner · manager · kasir
          </motion.p>
        </motion.div>
      </div>
    </main>
  );
}

// mata terbuka = tampilkan; mata dicoret = sembunyikan lagi
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}
