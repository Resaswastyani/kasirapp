'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Product } from '@/lib/types';
import { useApp, useCart } from '../providers';
import { Accordion } from '../ui/Modal';
import { rupiah } from '@/lib/format';
import { can } from '@/lib/roles';
import { CodeCard } from '../codes/Codes';
import { LabelModal } from '../codes/LabelModal';
import { BrandBadge } from '@/components/BrandBadge';

type Phase = 'focus' | 'split' | 'closing';

const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
const EASE_QUART = [0.76, 0, 0.24, 1] as const;

const VIEWS = [
  { s: 1, ox: 0.5, oy: 0.5, flip: false },
  { s: 1.75, ox: 0.3, oy: 0.35, flip: false },
  { s: 2.7, ox: 0.66, oy: 0.58, flip: false },
  { s: 1, ox: 0.5, oy: 0.5, flip: true },
];

const CONDITION_NOTE: Record<string, string> = {
  Baru: 'Barang baru, belum pernah dipakai, lengkap dengan label.',
  'Seperti baru': 'Dipakai satu-dua kali, tidak ada cacat yang terlihat.',
  'Sangat baik': 'Ada tanda pemakaian ringan, tanpa noda atau kerusakan.',
  Baik: 'Tanda pemakaian terlihat, tetap layak dan nyaman dipakai.',
};

function useViewport() {
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  useLayoutEffect(() => {
    const f = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return vp;
}

export function ProductDetail({
  product,
  origin,
  onClosingStart,
  onClosed,
}: {
  product: Product;
  origin: DOMRect;
  onClosingStart: () => void;
  onClosed: () => void;
}) {
  const { user } = useApp();
  const cart = useCart();
  const vp = useViewport();
  const [phase, setPhase] = useState<Phase>('focus');
  const [view, setView] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const [labelOpen, setLabelOpen] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const desk = vp.w >= 1024;
  const side = vp.w >= 768;
  const leftW = desk ? vp.w * 0.52 : side ? vp.w * 0.48 : vp.w;
  const panelH = side ? vp.h : Math.round(vp.h * 0.42);

  useEffect(() => {
    const t = setTimeout(() => setPhase((p) => (p === 'focus' ? 'split' : p)), desk ? 1150 : 950);
    return () => clearTimeout(t);
  }, [desk]);

  useEffect(() => {
    if (phase === 'split' && !desk) setScrollable(true);
  }, [phase, desk]);

  const close = () => {
    if (phase === 'closing') return;
    setPhase('closing');
    onClosingStart();
    setTimeout(onClosed, 720);
  };

  useEffect(() => {
    // Escape di modal label hanya menutup modal itu, bukan panel detail
    const h = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[role="dialog"]') && close();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  /* ------------------------------ geometri ------------------------------ */
  const fSize = side ? Math.min(vp.w * 0.34, vp.h * 0.56) : Math.min(vp.w * 0.68, vp.h * 0.42);
  const sSize = side ? Math.min(leftW * 0.72, vp.h * 0.7) : Math.min(vp.w * 0.74, panelH * 0.8);
  const rects = {
    origin: { x: origin.left, y: origin.top, width: origin.width, height: origin.height },
    focus: { x: vp.w / 2 - fSize / 2, y: vp.h / 2 - fSize / 2 + (side ? 0 : 30), width: fSize, height: fSize },
    split: { x: leftW / 2 - sSize / 2, y: panelH / 2 - sSize / 2 + (side ? 0 : 18), width: sSize, height: sSize },
  };
  const imgTarget = phase === 'closing' ? rects.origin : phase === 'focus' ? rects.focus : rects.split;
  const v = VIEWS[view]!;
  const imgTransition =
    phase === 'focus'
      ? { duration: 1.0, ease: EASE_EXPO }
      : phase === 'split'
        ? { duration: 1.05, ease: EASE_QUART, scale: { duration: 0.8, ease: EASE_EXPO }, scaleX: { duration: 0.6, ease: EASE_EXPO } }
        : { duration: 0.7, ease: [0.65, 0, 0.35, 1] as const };

  const clipSplit = side ? `inset(0px ${Math.round(vp.w - leftW)}px 0px 0px)` : `inset(0px 0px ${Math.round(vp.h - panelH)}px 0px)`;
  const clipFull = 'inset(0px 0px 0px 0px)';

  const lines = [product.brand || product.category || 'Koleksi', product.name, product.edition];
  const inCart = cart.lines.find((l) => l.product.id === product.id)?.qty ?? 0;
  const maxQty = Math.max(0, product.stock - inCart);
  const showCost = can(user.role, 'manageProducts');

  function addToCart() {
    const ok = cart.add(product, qty, imgRef.current?.getBoundingClientRect() ?? null);
    if (ok) {
      setAdded(true);
      setQty(1);
      setTimeout(() => setAdded(false), 1400);
    }
  }

  const titleLine = (text: string, i: number, mode: 'focus' | 'split') => (
    // Saat judul "terbang" (layout animation) pembungkus tidak boleh memotong (overflow-hidden).
    <span key={i} className={`block pb-[0.06em] -mb-[0.06em] ${mode === 'split' && desk ? '' : 'overflow-hidden'}`}>
      <motion.span
        layoutId={desk ? `title-${product.id}-${i}` : undefined}
        className={`block whitespace-nowrap ${i === 2 ? 'text-accent' : ''}`}
        initial={mode === 'focus' || !desk ? { y: '110%' } : false}
        animate={{ y: 0 }}
        transition={{
          y: { duration: 0.9, ease: EASE_EXPO, delay: mode === 'focus' ? 0.28 + i * 0.1 : 0.15 + i * 0.08 },
          layout: { duration: 1.0, ease: EASE_QUART },
        }}
        onLayoutAnimationComplete={() => i === 2 && setScrollable(true)}
      >
        {text}
      </motion.span>
    </span>
  );

  const stagger = (i: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: phase === 'closing' ? 0 : 1, y: 0 },
    transition: phase === 'closing' ? { duration: 0.2 } : { duration: 0.8, ease: EASE_EXPO, delay: 0.45 + i * 0.07 },
  });

  return (
    <div className="fixed inset-0 z-40">
      {/* lapisan klik untuk menutup saat fase fokus */}
      <div className="absolute inset-0" onClick={phase === 'focus' ? close : undefined} />

      {/* judul besar fase fokus */}
      {phase === 'focus' && (
        <div className={`pointer-events-none absolute inset-0 z-10 flex items-center ${side ? 'pl-[8vw]' : 'justify-center px-5 text-center'}`}>
          <h2 className="display" style={{ fontSize: side ? 'min(7.2vw, 128px)' : '11vw' }}>
            {lines.map((l, i) => titleLine(l, i, 'focus'))}
          </h2>
        </div>
      )}

      {/* latar panel kanan / bawah (wipe) */}
      <motion.div
        className="absolute bg-soft"
        style={side ? { left: leftW, top: 0, right: 0, bottom: 0 } : { left: 0, right: 0, top: panelH, bottom: 0 }}
        initial={{ clipPath: side ? 'inset(0% 0% 0% 100%)' : 'inset(100% 0% 0% 0%)' }}
        animate={{
          clipPath:
            phase === 'split' ? 'inset(0% 0% 0% 0%)' : side ? 'inset(0% 0% 0% 100%)' : 'inset(100% 0% 0% 0%)',
        }}
        transition={{ duration: phase === 'closing' ? 0.55 : 1.0, ease: EASE_QUART }}
      />

      {/* panel gambar (kiri / atas) */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        initial={{ clipPath: clipFull, backgroundColor: 'rgba(215,215,214,0)' }}
        animate={{
          clipPath: phase === 'split' ? clipSplit : clipFull,
          backgroundColor: phase === 'split' ? 'rgba(215,215,214,1)' : 'rgba(215,215,214,0)',
        }}
        transition={{ duration: phase === 'closing' ? 0.5 : 1.0, ease: EASE_QUART }}
      >
        { }
        <motion.img
          ref={imgRef}
          src={product.image || '/brand/mark.svg'}
          alt={product.name}
          draggable={false}
          className="absolute left-0 top-0 object-contain"
          initial={{ ...rects.origin, scale: 1, scaleX: 1 }}
          animate={{ ...imgTarget, scale: phase === 'split' ? v.s : 1, scaleX: phase === 'split' && v.flip ? -1 : 1 }}
          style={{ originX: v.ox, originY: v.oy }}
          transition={imgTransition}
        />
      </motion.div>

      {/* tombol kembali + thumbnail */}
      <AnimatePresence>
        {phase === 'split' && (
          <>
            <motion.button
              key="back"
              onClick={close}
              className="pill absolute left-3 top-3 z-30 px-3.5 py-2 text-[11px] font-semibold transition hover:text-accent sm:left-5 sm:top-5"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.5, duration: 0.6, ease: EASE_EXPO } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              ← kembali
            </motion.button>
            <motion.div
              key="thumbs"
              className={`absolute z-30 flex gap-2 ${side ? 'left-4 top-1/2 -translate-y-1/2 flex-col sm:left-6' : 'left-1/2 -translate-x-1/2 flex-row'}`}
              style={side ? undefined : { top: panelH - 46 }}
              initial={{ opacity: 0, x: side ? -12 : 0 }}
              animate={{ opacity: 1, x: 0, transition: { delay: 0.7, duration: 0.6, ease: EASE_EXPO } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              {VIEWS.map((vw, i) => (
                <button
                  key={i}
                  onClick={() => setView(i)}
                  className={`grid h-9 w-9 place-items-center overflow-hidden rounded-lg transition sm:h-10 sm:w-10 ${
                    view === i ? 'bg-white shadow-md' : 'bg-white/35 hover:bg-white/70'
                  }`}
                  aria-label={`Tampilan ${i + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt=""
                    className="h-7 w-7 object-contain"
                    style={{ transform: `scale(${vw.s * (vw.flip ? -1 : 1)}, ${vw.s})`, transformOrigin: `${vw.ox * 100}% ${vw.oy * 100}%` }}
                  />
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* konten detail */}
      {phase !== 'focus' && (
        <div
          className={`absolute z-20 thin-scroll ${scrollable ? 'overflow-y-auto' : 'overflow-visible'}`}
          style={side ? { left: leftW, top: 0, right: 0, bottom: 0 } : { left: 0, right: 0, top: panelH, bottom: 0 }}
        >
          <div className={`flex min-h-full flex-col justify-center ${desk ? 'px-[5vw] py-24' : side ? 'px-8 py-20' : 'px-5 pb-10 pt-7'}`}>
            {product.brand && (
              <motion.div
                className="mb-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: phase === 'closing' ? 0 : 1, y: 0 }}
                transition={{ duration: 0.4, delay: phase === 'closing' ? 0 : 0.25 }}
              >
                <BrandBadge brand={product.brand} size={desk ? 34 : 28} />
              </motion.div>
            )}
            <motion.h2
              className="display"
              style={{ fontSize: desk ? 'min(3.15vw, 56px)' : side ? '4.4vw' : '8.6vw' }}
              animate={{ opacity: phase === 'closing' ? 0 : 1 }}
              transition={{ duration: 0.2 }}
            >
              {lines.map((l, i) => titleLine(l, i, 'split'))}
            </motion.h2>

            <motion.p {...stagger(0)} className="mt-5 max-w-[400px] text-[12px] leading-relaxed text-ink-2">
              {product.description}
            </motion.p>

            <motion.dl {...stagger(1)} className="mt-6 grid max-w-[460px] grid-cols-2 gap-x-6 gap-y-1.5 text-[11px]">
              {[
                ['Merek', product.brand || '—', 'Edisi', product.edition],
                ['Ukuran', product.size || '—', 'Warna', product.color || '—'],
                ['Bahan', product.material || '—', 'Kondisi', product.condition],
              ].map(([a, b, c, d]) => (
                <div key={a} className="contents">
                  <div className="flex gap-3"><dt className="w-14 shrink-0 text-muted">{a}</dt><dd className="truncate">{b}</dd></div>
                  <div className="flex gap-3"><dt className="w-14 shrink-0 text-muted">{c}</dt><dd className="truncate">{d}</dd></div>
                </div>
              ))}
            </motion.dl>

            <motion.div {...stagger(2)} className="mt-6 max-w-[460px] border-t hairline">
              <Accordion title="Kondisi">{CONDITION_NOTE[product.condition] ?? product.condition}</Accordion>
              <Accordion title="Tentang barang ini">
                {product.description} Kategori: {product.category ?? '—'}.
              </Accordion>
              <Accordion title="Stok & SKU">
                <div className="grid grid-cols-2 gap-1">
                  <span className="text-muted">SKU</span><span className="font-mono">{product.sku}</span>
                  <span className="text-muted">Stok tersedia</span><span>{product.stock} pcs</span>
                  {inCart > 0 && (<><span className="text-muted">Di keranjang</span><span>{inCart} pcs</span></>)}
                  {showCost && (
                    <>
                      <span className="text-muted">Harga modal</span><span>{rupiah(product.cost)}</span>
                      <span className="text-muted">Margin</span>
                      <span>{product.price ? Math.round(((product.price - product.cost) / product.price) * 100) : 0}%</span>
                    </>
                  )}
                </div>
              </Accordion>
              <Accordion title="Barcode & QR">
                <div className="max-w-[340px]">
                  <CodeCard sku={product.sku} compact />
                </div>
                <p className="mt-2 text-[11px] text-muted">Pindai barcode atau QR ini untuk langsung menambah barang ke keranjang.</p>
                <button onClick={() => setLabelOpen(true)} className="mt-2 text-[11px] font-semibold text-accent">cetak label →</button>
              </Accordion>
            </motion.div>

            <motion.div {...stagger(3)} className="mt-7 flex flex-wrap items-center gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:bg-soft/90 max-md:px-5 max-md:py-3 max-md:backdrop-blur-md [&>button]:max-md:flex-1">
              {maxQty > 0 && (
                <div className="flex h-[46px] items-center rounded-xl bg-white/70">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-full w-10 text-[16px] transition hover:text-accent" aria-label="Kurangi">−</button>
                  <span className="w-6 text-center text-[13px] font-semibold tabular">{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className="h-full w-10 text-[16px] transition hover:text-accent" aria-label="Tambah">+</button>
                </div>
              )}
              <button
                onClick={addToCart}
                disabled={maxQty <= 0}
                className="btn btn-accent btn-lg min-w-0 justify-between gap-3 max-sm:px-4 sm:min-w-[230px] sm:gap-6"
              >
                <span className="tabular">{rupiah(product.price * (maxQty > 0 ? qty : 1))}</span>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={added ? 'ok' : maxQty <= 0 ? 'out' : 'add'}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {added ? '✓ masuk keranjang' : product.stock <= 0 ? 'stok habis' : maxQty <= 0 ? 'semua di keranjang' : 'tambah ke keranjang'}
                  </motion.span>
                </AnimatePresence>
              </button>
            </motion.div>
            <motion.p {...stagger(4)} className="mt-3 h-4 text-[11px] text-muted">
              {inCart > 0 ? (
                <>
                  {inCart} di keranjang ·{' '}
                  <button onClick={() => cart.setOpen(true)} className="font-semibold text-ink underline underline-offset-2 hover:text-accent">
                    lihat keranjang
                  </button>
                </>
              ) : (
                <>stok tersedia {product.stock} pcs · SKU {product.sku}</>
              )}
            </motion.p>
          </div>
        </div>
      )}
      <LabelModal open={labelOpen} onClose={() => setLabelOpen(false)} products={[product]} />
    </div>
  );
}
