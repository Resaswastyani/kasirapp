'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/lib/types';
import { Logo } from '../Logo';
import { rupiah } from '@/lib/format';

type Props = {
  products: Product[];
  onOpen: (p: Product, rect: DOMRect) => void;
  hiddenId: number | null;
  dim: boolean;
  /** berubah -> kanvas di-reset & animasi masuk diputar ulang */
  resetKey: string;
};

type Cell = { key: string; x: number; y: number; slot: number };

const CAT_SCALE: Record<string, number> = { Kacamata: 0.74, Aksesoris: 0.82, Sepatu: 0.96 };

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function cellSize(vw: number) {
  if (vw < 640) return { w: Math.round(vw / 2.05), h: Math.round(vw / 2.05) + 10 };
  if (vw < 1024) return { w: Math.round(vw / 3.1), h: Math.round(vw / 3.2) };
  return { w: Math.round(Math.min(340, Math.max(260, vw / 4.6))), h: Math.round(Math.min(320, Math.max(250, vw / 4.9))) };
}

export function ProductCanvas({ products, onOpen, hiddenId, dim, resetKey }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  const [range, setRange] = useState({ c0: 0, c1: -1, r0: 0, r1: -1 });
  const [hover, setHover] = useState<Product | null>(null);
  const [intro, setIntro] = useState(true);

  const cs = useMemo(() => cellSize(vp.w), [vp.w]);

  /* ---------------- tata letak "tile" yang diulang tanpa batas ---------------- */
  const tile = useMemo(() => {
    const n = products.length;
    const cols = n <= 8 ? 3 : n <= 15 ? 4 : 5;
    const rows = Math.max(3, Math.ceil((n + 1) / cols));
    const logo = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    const slots: (Product | null)[] = [];
    let k = 0;
    for (let s = 0; s < cols * rows; s++) {
      if (s === logo) slots.push(null);
      else slots.push(n ? products[k++ % n]! : null);
    }
    return { cols, rows, logo, slots };
  }, [products]);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  /* ----------------------------- fisika pan ----------------------------- */
  const pos = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const vel = useRef({ x: 0, y: 0 });
  const drag = useRef({ active: false, id: -1, sx: 0, sy: 0, lx: 0, ly: 0, moved: 0, pid: null as number | null, el: null as HTMLElement | null });
  const mouse = useRef({ x: -100, y: -100, cx: -100, cy: -100 });
  const rangeRef = useRef(range);
  const dimRef = useRef(dim);
  dimRef.current = dim;

  const center = useCallback(() => {
    const lc = tile.logo % tile.cols;
    const lr = Math.floor(tile.logo / tile.cols);
    const w = window.innerWidth, h = window.innerHeight;
    const c = cellSize(w);
    const x = w / 2 - (lc * c.w + c.w / 2);
    const y = h / 2 - (lr * c.h + c.h / 2);
    pos.current = { x, y };
    target.current = { x, y };
    vel.current = { x: 0, y: 0 };
  }, [tile]);

  useLayoutEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // reset posisi + animasi masuk saat filter berubah
  useLayoutEffect(() => {
    center();
    setIntro(true);
    const t = setTimeout(() => setIntro(false), 1600);
    return () => clearTimeout(t);
  }, [resetKey, center]);

  useEffect(() => {
    let raf = 0;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const loop = () => {
      const d = drag.current;
      if (!d.active) {
        target.current.x += vel.current.x;
        target.current.y += vel.current.y;
        vel.current.x *= 0.925;
        vel.current.y *= 0.925;
        if (Math.abs(vel.current.x) < 0.02) vel.current.x = 0;
        if (Math.abs(vel.current.y) < 0.02) vel.current.y = 0;
      }
      const p = pos.current;
      const ease = d.active ? 0.32 : 0.14;
      p.x += (target.current.x - p.x) * ease;
      p.y += (target.current.y - p.y) * ease;
      if (worldRef.current) worldRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`;

      const w = window.innerWidth, h = window.innerHeight;
      const c = cellSize(w);
      const c0 = Math.floor(-p.x / c.w) - 1, c1 = Math.floor((-p.x + w) / c.w) + 1;
      const r0 = Math.floor(-p.y / c.h) - 1, r1 = Math.floor((-p.y + h) / c.h) + 1;
      const R = rangeRef.current;
      if (c0 !== R.c0 || c1 !== R.c1 || r0 !== R.r0 || r1 !== R.r1) {
        rangeRef.current = { c0, c1, r0, r1 };
        setRange(rangeRef.current);
      }

      // kursor "+" mengikuti mouse dengan sedikit jeda
      if (fine && cursorRef.current) {
        const m = mouse.current;
        m.cx += (m.x - m.cx) * 0.22;
        m.cy += (m.y - m.cy) * 0.22;
        cursorRef.current.style.transform = `translate3d(${m.cx.toFixed(1)}px, ${m.cy.toFixed(1)}px, 0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ------------------------------- input ------------------------------- */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (dimRef.current) return;
      e.preventDefault();
      const k = e.deltaMode === 1 ? 32 : 1;
      target.current.x -= (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k;
      target.current.y -= (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      if (dimRef.current) return;
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]')) return;
      const c = cellSize(window.innerWidth);
      if (e.key === 'ArrowLeft') target.current.x += c.w;
      else if (e.key === 'ArrowRight') target.current.x -= c.w;
      else if (e.key === 'ArrowUp') target.current.y += c.h;
      else if (e.key === 'ArrowDown') target.current.y -= c.h;
    };
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (dim || e.button !== 0) return;
    const item = (e.target as HTMLElement).closest<HTMLElement>('[data-pid]');
    drag.current = { active: true, id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, pid: item ? Number(item.dataset.pid) : null, el: item };
    vel.current = { x: 0, y: 0 };
    rootRef.current?.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    mouse.current.x = e.clientX;
    mouse.current.y = e.clientY;
    const d = drag.current;
    if (d.active && d.id === e.pointerId) {
      const dx = e.clientX - d.lx, dy = e.clientY - d.ly;
      d.lx = e.clientX;
      d.ly = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);
      target.current.x += dx;
      target.current.y += dy;
      vel.current.x = vel.current.x * 0.5 + dx * 0.5;
      vel.current.y = vel.current.y * 0.5 + dy * 0.5;
      if (d.moved > 6 && hover) setHover(null);
    } else if (!dim && e.pointerType === 'mouse') {
      const item = (e.target as HTMLElement).closest<HTMLElement>('[data-pid]');
      const p = item ? productById.get(Number(item.dataset.pid)) ?? null : null;
      if (p?.id !== hover?.id) setHover(p);
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.active || d.id !== e.pointerId) return;
    d.active = false;
    rootRef.current?.releasePointerCapture(e.pointerId);
    if (d.moved < 7 && d.pid != null) {
      vel.current = { x: 0, y: 0 };
      const p = productById.get(d.pid);
      const el = d.el?.querySelector('img');
      if (p && el) {
        setHover(null);
        onOpen(p, el.getBoundingClientRect());
      }
    } else {
      vel.current.x *= 1.6;
      vel.current.y *= 1.6;
    }
  };

  /* ---------------------------- sel yang tampak ---------------------------- */
  const cells: Cell[] = [];
  if (range.c1 >= range.c0) {
    for (let r = range.r0; r <= range.r1; r++) {
      for (let c = range.c0; c <= range.c1; c++) {
        const tc = ((c % tile.cols) + tile.cols) % tile.cols;
        const tr = ((r % tile.rows) + tile.rows) % tile.rows;
        cells.push({ key: `${c}:${r}`, x: c * cs.w, y: r * cs.h, slot: tr * tile.cols + tc });
      }
    }
  }
  const cx = -pos.current.x + vp.w / 2, cy = -pos.current.y + vp.h / 2;

  return (
    <div
      ref={rootRef}
      className={`fixed inset-0 touch-none select-none overflow-hidden ${dim ? '' : 'cursor-grab active:cursor-grabbing'} ${hover ? 'md:cursor-none' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => setHover(null)}
    >
      <div ref={worldRef} className="absolute left-0 top-0 will-change-transform">
        {products.length > 0 &&
          cells.map((cell) => {
            const p = tile.slots[cell.slot];
            const jx = (hash(cell.slot * 3 + 1) - 0.5) * cs.w * 0.22;
            const jy = (hash(cell.slot * 7 + 2) - 0.5) * cs.h * 0.18;
            const dist = Math.hypot(cell.x + cs.w / 2 - cx, cell.y + cs.h / 2 - cy);
            const delay = Math.min(0.9, dist / Math.max(vp.w, 900) * 0.9);
            return (
              <CellView
                key={cell.key}
                cellKey={cell.key}
                x={cell.x + jx}
                y={cell.y + jy}
                w={cs.w}
                h={cs.h}
                product={p}
                hidden={!!p && p.id === hiddenId}
                dim={dim}
                intro={intro}
                delay={delay}
              />
            );
          })}
      </div>

      {products.length === 0 && (
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <Logo className="mx-auto w-44 opacity-70" tagline={false} />
            <p className="display mt-6 text-[28px] text-ink/40">Tidak ada barang</p>
            <p className="mt-1 text-[12px] text-muted">Coba ubah filter atau kata pencarian.</p>
          </div>
        </div>
      )}

      {/* kursor oranye "+" */}
      <div ref={cursorRef} className="pointer-events-none fixed left-0 top-0 z-30 hidden md:block">
        <div
          className={`-translate-x-1/2 -translate-y-1/2 transition-[opacity,transform] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${
            hover && !dim ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
        >
          <div className="grid h-11 w-11 place-items-center rounded-full bg-accent text-[20px] font-light leading-none text-white shadow-[0_8px_20px_-6px_rgba(232,71,28,.7)]">
            +
          </div>
          {hover && (
            <div className="absolute left-1/2 top-[52px] -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink/90 px-2.5 py-1.5 text-center text-white">
              <p className="text-[11px] font-semibold leading-tight">{hover.name}</p>
              <p className="text-[10px] text-white/70 tabular">
                {rupiah(hover.price)} · {hover.stock > 0 ? `stok ${hover.stock}` : 'habis'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const CellView = memo(function CellView({
  cellKey, x, y, w, h, product, hidden, dim, intro, delay,
}: {
  cellKey: string; x: number; y: number; w: number; h: number; product: Product | null;
  hidden: boolean; dim: boolean; intro: boolean; delay: number;
}) {
  const scale = product ? CAT_SCALE[product.category ?? ''] ?? 1 : 1;
  const size = Math.min(w, h) * 0.7 * scale;
  const out = product ? product.stock <= 0 : false;
  return (
    <div
      data-key={cellKey}
      className="absolute flex items-center justify-center"
      style={{ left: x, top: y, width: w, height: h }}
    >
      <div
        className={`cv-item ${intro ? 'cv-enter' : ''}`}
        style={{ animationDelay: intro ? `${delay}s` : undefined }}
      >
        <div
          className="transition-[opacity,filter] duration-700 ease-[cubic-bezier(.16,1,.3,1)]"
          style={{
            opacity: hidden ? 0 : dim ? 0.22 : out ? 0.45 : 1,
            filter: dim ? 'grayscale(1) brightness(1.15)' : out ? 'grayscale(.8)' : 'none',
          }}
        >
          {product ? (
            <div data-pid={product.id} className="group relative" style={{ width: size, height: size }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.image || '/brand/mark.svg'}
                alt={product.name}
                draggable={false}
                className="h-full w-full object-contain transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.06]"
              />
              {out && (
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md bg-ink px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                  habis
                </span>
              )}
            </div>
          ) : (
            <div style={{ width: Math.min(w, h) * 0.82 }}>
              <Logo />
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
