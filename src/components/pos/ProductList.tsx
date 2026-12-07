'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { Product } from '@/lib/types';
import { rupiah } from '@/lib/format';
import { Logo } from '../Logo';
import { RevealTitle } from '../ui/Modal';
import { QrCode } from '../codes/Codes';
import { useCart } from '../providers';
import { BrandBadge } from '@/components/BrandBadge';

export type GroupBy = 'category' | 'brand' | 'edition';

const GROUP_BY: { v: GroupBy; label: string; field: (p: Product) => string }[] = [
  { v: 'category', label: 'kategori', field: (p) => p.category ?? 'Lainnya' },
  { v: 'brand', label: 'merek', field: (p) => p.brand || 'Tanpa merek' },
  { v: 'edition', label: 'edisi', field: (p) => p.edition || 'Lainnya' },
];

const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

type Props = {
  products: Product[];
  total: number;
  query: string;
  setQuery: (q: string) => void;
  /** Enter di kolom cari: kembalikan true bila teks adalah SKU yang dipindai (lalu kolom dikosongkan). */
  onSubmitQuery: (q: string) => boolean;
  groupBy: GroupBy;
  setGroupBy: (g: GroupBy) => void;
  onOpen: (p: Product, rect: DOMRect) => void;
  onLabel: (p: Product) => void;
  onReset: () => void;
  hiddenId: number | null;
  dim: boolean;
  searchRef: React.RefObject<HTMLInputElement | null>;
  /** tombol filter + pilihan tampilan, ditaruh di ujung kanan toolbar */
  /** tombol scan + filter (di mobile tampil di samping kolom cari) */
  tools: React.ReactNode;
  /** pilihan tampilan daftar/kanvas */
  viewTools: React.ReactNode;
};

export function ProductList({
  products, total, query, setQuery, onSubmitQuery, groupBy, setGroupBy, onOpen, onLabel, onReset, hiddenId, dim, searchRef, tools, viewTools,
}: Props) {
  const cart = useCart();
  const scrollRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState('');

  const groups = useMemo(() => {
    const field = GROUP_BY.find((g) => g.v === groupBy)!.field;
    const m = new Map<string, Product[]>();
    for (const p of products) {
      const k = field(p);
      const arr = m.get(k);
      if (arr) arr.push(p);
      else m.set(k, [p]);
    }
    const arr = [...m].map(([name, items]) => ({
      name,
      id: `grp-${slug(name)}`,
      items: [...items].sort((a, b) => a.name.localeCompare(b.name, 'id')),
    }));
    // kategori sudah berurutan sesuai pengaturan toko; merek & edisi diurutkan abjad
    if (groupBy !== 'category') arr.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return arr;
  }, [products, groupBy]);

  const inCart = useMemo(() => new Map(cart.lines.map((l) => [l.product.id, l.qty])), [cart.lines]);

  /* ------------------ penanda kelompok aktif saat menggulir ------------------ */
  const spy = useCallback(() => {
    const root = scrollRef.current;
    const bar = barRef.current;
    if (!root || !bar) return;
    const line = bar.getBoundingClientRect().bottom + 24;
    let cur = groups[0]?.id ?? '';
    for (const g of groups) {
      const el = document.getElementById(g.id);
      if (el && el.getBoundingClientRect().top <= line) cur = g.id;
    }
    setActive(cur);
  }, [groups]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(spy);
    };
    on();
    root.addEventListener('scroll', on, { passive: true });
    return () => {
      root.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, [spy]);

  const jump = (id: string) => {
    const root = scrollRef.current;
    const el = document.getElementById(id);
    const bar = barRef.current;
    if (!root || !el || !bar) return;
    const offset = bar.getBoundingClientRect().bottom - root.getBoundingClientRect().top + 8;
    root.scrollTo({ top: el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - offset, behavior: 'smooth' });
  };

  const add = useCallback(
    (p: Product, rect: DOMRect | null) => {
      cart.add(p, 1, rect);
    },
    [cart],
  );

  return (
    <div ref={scrollRef} className="thin-scroll fixed inset-0 overflow-y-auto overscroll-contain">
      {/* tirai atas agar isi yang tergulir memudar di bawah navigasi */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[15] h-16 bg-gradient-to-b from-canvas via-canvas/85 to-transparent sm:h-20" />

      <div
        className="relative mx-auto w-full max-w-[1440px] px-4 pb-40 pt-20 transition-[opacity,filter] duration-700 ease-[cubic-bezier(.16,1,.3,1)] sm:px-8 sm:pt-24 lg:px-12"
        style={{ opacity: dim ? 0.22 : 1, filter: dim ? 'grayscale(1) brightness(1.15)' : 'none' }}
      >
        <div className="absolute left-4 top-4 z-20 w-[92px] sm:left-8 sm:top-6 lg:left-12">
          <Logo tagline={false} />
        </div>

        <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="label fade-up mb-3 text-muted">Kasir · {total} barang</p>
            <RevealTitle lines={['Pilih']} accent="barang" className="text-[clamp(44px,11vw,56px)] sm:text-[64px] lg:text-[84px]" />
          </div>
          <p className="fade-up max-w-[340px] text-[11px] leading-relaxed text-muted" style={{ animationDelay: '.25s' }}>
            Klik barang untuk melihat detail, tekan <b className="text-ink">+</b> untuk langsung memasukkan ke keranjang.
            Scan barcode atau QR, atau ketik SKU lalu Enter.
          </p>
        </header>

        {/* toolbar lengket: cari, kelompok, filter, tampilan + lompat ke kelompok */}
        <div ref={barRef} className="sticky top-[58px] z-20 sm:top-[72px]">
          <motion.div
            className="pill flex flex-col gap-2 !bg-[#f4f4f2]/92 p-2"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_EXPO, delay: 0.2 }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex h-10 min-w-0 flex-1 items-center sm:basis-[220px]">
                <svg className="pointer-events-none absolute left-3 text-muted" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <circle cx="7" cy="7" r="5.2" />
                  <path d="m11 11 3.5 3.5" />
                </svg>
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && query.trim() && onSubmitQuery(query)) setQuery('');
                    if (e.key === 'Escape') {
                      if (query) setQuery('');
                      else e.currentTarget.blur();
                    }
                  }}
                  placeholder="Cari nama, merek, warna, atau SKU…"
                  aria-label="Cari barang"
                  className="h-full w-full rounded-xl bg-white/70 pl-9 pr-16 text-[16px] outline-none sm:text-[13px] transition placeholder:text-muted/80 focus:bg-white focus:ring-2 focus:ring-accent/30"
                />
                {query ? (
                  <button onClick={() => setQuery('')} className="absolute right-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-muted hover:text-accent">
                    hapus
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-3 hidden rounded border border-black/10 px-1.5 text-[10px] text-muted sm:block">/</kbd>
                )}
              </label>

              <div className="flex items-center gap-1.5 sm:order-last sm:ml-auto">{tools}</div>

              <div className="flex basis-full items-center justify-between gap-2 sm:contents">
              <div className="flex items-center gap-1 rounded-xl bg-black/[0.04] p-1" role="radiogroup" aria-label="Kelompokkan menurut">
                {GROUP_BY.map((g) => (
                  <button
                    key={g.v}
                    role="radio"
                    aria-checked={groupBy === g.v}
                    onClick={() => setGroupBy(g.v)}
                    className="relative rounded-lg px-2.5 py-2 text-[11px] font-semibold sm:py-1.5"
                  >
                    {groupBy === g.v && (
                      <motion.span layoutId="group-by" className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                    )}
                    <span className={`relative ${groupBy === g.v ? 'text-ink' : 'text-muted'}`}>{g.label}</span>
                  </button>
                ))}
              </div>
              <div className="sm:order-last">{viewTools}</div>
              </div>
            </div>

            {groups.length > 1 && (
              <div className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {groups.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => jump(g.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2 text-[11px] font-semibold transition sm:px-3 sm:py-1 ${
                      active === g.id ? 'bg-ink text-white' : 'bg-white/50 text-ink-2 hover:bg-white'
                    }`}
                  >
                    {g.name} <span className="ml-0.5 tabular opacity-60">{g.items.length}</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {groups.length === 0 ? (
          <div className="py-24 text-center">
            <p className="display text-[clamp(36px,7vw,72px)]">
              <span className="reveal-line"><span>Tidak</span></span>
              <span className="reveal-line"><span className="text-accent" style={{ animationDelay: '.08s' }}>ketemu</span></span>
            </p>
            <p className="mt-4 text-[12px] text-muted">{query ? <>Tidak ada barang yang cocok dengan “{query}”.</> : 'Tidak ada barang dengan filter ini.'}</p>
            <button onClick={onReset} className="btn btn-accent mt-5">reset pencarian & filter</button>
          </div>
        ) : (
          groups.map((g) => (
            <section key={`${groupBy}:${g.id}`} id={g.id} className="mt-10 first-of-type:mt-8">
              <div className="flex items-end justify-between gap-4 border-b hairline pb-2">
                <h2 className="display overflow-hidden pb-[0.06em] text-[clamp(30px,5.2vw,64px)]">
                  <motion.span
                    className="block"
                    initial={{ y: '105%' }}
                    whileInView={{ y: 0 }}
                    viewport={{ once: true, root: scrollRef }}
                    transition={{ duration: 0.9, ease: EASE_EXPO }}
                  >
                    {g.name}
                  </motion.span>
                </h2>
                <span className="label mb-2 shrink-0 text-muted tabular">{g.items.length} barang</span>
              </div>
              <ul className="mt-1">
                {g.items.map((p, i) => (
                  <Row
                    key={p.id}
                    p={p}
                    i={i}
                    root={scrollRef}
                    hidden={p.id === hiddenId}
                    inCart={inCart.get(p.id) ?? 0}
                    onOpen={onOpen}
                    onAdd={add}
                    onLabel={onLabel}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

const Row = memo(function Row({
  p, i, root, hidden, inCart, onOpen, onAdd, onLabel,
}: {
  p: Product;
  i: number;
  root: React.RefObject<HTMLDivElement | null>;
  hidden: boolean;
  inCart: number;
  onOpen: (p: Product, rect: DOMRect) => void;
  onAdd: (p: Product, rect: DOMRect | null) => void;
  onLabel: (p: Product) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const out = p.stock <= 0;
  const left = p.stock - inCart;
  const open = () => imgRef.current && onOpen(p, imgRef.current.getBoundingClientRect());

  return (
    <motion.li
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, root, margin: '0px 0px -4% 0px' }}
      transition={{ duration: 0.8, ease: EASE_EXPO, delay: Math.min(i, 8) * 0.045 }}
      className="border-b hairline last:border-b-0"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        }}
        aria-label={`${p.name}, ${rupiah(p.price)}, ${out ? 'stok habis' : `stok ${p.stock}`}`}
        className="group my-1 grid cursor-pointer grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-2 py-2 transition-colors duration-300 hover:bg-white/55 focus-visible:bg-white/55 focus-visible:outline-none sm:gap-4 sm:px-3 md:grid-cols-[22px_76px_minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:grid-cols-[22px_76px_minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_44px_auto]"
      >
        <span className="hidden text-[11px] text-muted tabular md:block">{String(i + 1).padStart(2, '0')}</span>

        <div className="relative grid h-16 w-16 place-items-center rounded-xl bg-soft/60 transition-colors duration-300 group-hover:bg-soft md:h-[76px] md:w-[76px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={p.image || '/brand/mark.svg'}
            alt=""
            draggable={false}
            className="h-[84%] w-[84%] object-contain transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-rotate-3 group-hover:scale-110"
            style={{ opacity: hidden ? 0 : out ? 0.5 : 1, filter: out ? 'grayscale(.8)' : undefined }}
          />
          {out && (
            <span className="absolute rounded bg-ink px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">habis</span>
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold leading-tight sm:text-[15px]">{p.name}</p>
          <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
            <BrandBadge brand={p.brand} size={14} />
            <span className="truncate">
              {p.brand || '—'} · <span className={p.edition === 'Rilis Baru' ? 'text-accent' : ''}>{p.edition}</span>
            </span>
          </p>
          <p className="mt-1 flex items-baseline gap-2 md:hidden">
            <span className="text-[13px] font-semibold tabular">{rupiah(p.price)}</span>
            <span className="truncate font-mono text-[10px] text-muted">{p.sku}</span>
          </p>
        </div>

        <div className="hidden min-w-0 md:block">
          <p className="font-mono text-[11px] tracking-wide">{p.sku}</p>
          <p className="truncate text-[11px] text-muted">{[p.size, p.condition].filter(Boolean).join(' · ')}</p>
        </div>

        <div className="hidden text-[11px] md:block">
          {out ? (
            <span className="chip bg-accent text-white">habis</span>
          ) : (
            <span className={`chip ${p.stock <= 5 ? 'bg-accent/12 text-accent' : 'bg-black/[0.05] text-ink-2'}`}>stok {p.stock}</span>
          )}
          {inCart > 0 && <p className="mt-1 text-[10px] font-semibold text-accent">{inCart} di keranjang</p>}
        </div>

        <p className="display normal-case hidden whitespace-nowrap text-right text-[clamp(16px,1.45vw,22px)] tabular md:block">{rupiah(p.price)}</p>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onLabel(p);
          }}
          className="hidden h-11 w-11 place-items-center rounded-lg bg-white p-1 text-black shadow-sm transition hover:scale-110 lg:grid"
          aria-label={`Barcode & QR ${p.name}`}
          title="Barcode & QR"
        >
          <QrCode value={p.sku} className="h-full w-full" />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onAdd(p, imgRef.current?.getBoundingClientRect() ?? null);
          }}
          disabled={left <= 0}
          className="grid h-10 w-10 place-items-center rounded-full bg-accent text-[20px] leading-none text-white transition hover:scale-110 active:scale-95 disabled:bg-ink/10 disabled:text-ink/35 disabled:hover:scale-100"
          aria-label={`Tambah ${p.name} ke keranjang`}
          title={out ? 'Stok habis' : left <= 0 ? 'Semua stok sudah di keranjang' : 'Tambah ke keranjang'}
        >
          +
        </button>
      </div>
    </motion.li>
  );
});
