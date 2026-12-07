'use client';

import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import type { Product } from '@/lib/types';
import { Backdrop, useEscape } from '../ui/Modal';

export type Filters = { brand: string; category: string; condition: string; edition: string; q: string };
export const EMPTY_FILTERS: Filters = { brand: '', category: '', condition: '', edition: '', q: '' };

export function applyFilters(products: Product[], f: Filters, skip?: keyof Filters) {
  const q = f.q.trim().toLowerCase();
  return products.filter(
    (p) =>
      (skip === 'brand' || !f.brand || p.brand === f.brand) &&
      (skip === 'category' || !f.category || p.category === f.category) &&
      (skip === 'condition' || !f.condition || p.condition === f.condition) &&
      (skip === 'edition' || !f.edition || p.edition === f.edition) &&
      (!q || `${p.name} ${p.brand} ${p.sku} ${p.color} ${p.category}`.toLowerCase().includes(q)),
  );
}

export function activeCount(f: Filters) {
  return [f.brand, f.category, f.condition, f.edition, f.q.trim()].filter(Boolean).length;
}

const GROUPS: { key: Exclude<keyof Filters, 'q'>; title: string; field: (p: Product) => string }[] = [
  { key: 'brand', title: 'Merek', field: (p) => p.brand },
  { key: 'category', title: 'Kategori', field: (p) => p.category ?? 'Lainnya' },
  { key: 'condition', title: 'Kondisi', field: (p) => p.condition },
  { key: 'edition', title: 'Edisi', field: (p) => p.edition },
];

export function FilterPanel({
  open,
  onClose,
  products,
  filters,
  setFilters,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  filters: Filters;
  setFilters: (f: Filters) => void;
}) {
  useEscape(open, onClose);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus({ preventScroll: true }), 320);
  }, [open]);

  // jumlah per opsi dihitung dari filter lain (faceted)
  const groups = useMemo(
    () =>
      GROUPS.map((g) => {
        const base = applyFilters(products, filters, g.key);
        const counts = new Map<string, number>();
        for (const p of base) counts.set(g.field(p), (counts.get(g.field(p)) ?? 0) + 1);
        const all = [...new Set(products.map(g.field))].sort((a, b) => a.localeCompare(b, 'id'));
        return { ...g, total: base.length, options: all.map((o) => ({ value: o, n: counts.get(o) ?? 0 })) };
      }),
    [products, filters],
  );

  const result = applyFilters(products, filters).length;

  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <Backdrop onClick={onClose} z={65} strong />
          <div className="pointer-events-none fixed inset-0 z-[66] flex items-end justify-center p-3 sm:items-center sm:p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
              className="pointer-events-auto relative max-h-[86dvh] w-full max-w-[860px] overflow-y-auto no-scrollbar rounded-2xl bg-accent p-5 text-ink shadow-[0_40px_90px_-30px_rgba(120,30,0,.55)] sm:p-7"
            >
              <button onClick={onClose} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full text-lg transition hover:bg-black/10" aria-label="Tutup filter">
                ×
              </button>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="mb-6 mr-10 flex items-center gap-3 border-b border-black/25 pb-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                <input
                  ref={searchRef}
                  value={filters.q}
                  onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                  placeholder="Cari nama, SKU, warna…"
                  className="w-full bg-transparent text-[15px] font-medium placeholder:text-black/45 focus:outline-none"
                />
                {filters.q && (
                  <button onClick={() => setFilters({ ...filters, q: '' })} className="text-[11px] font-semibold underline underline-offset-2">hapus</button>
                )}
              </motion.div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-[2fr_1fr_1fr_1fr]">
                {groups.map((g, gi) => (
                  <motion.div
                    key={g.key}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.14 + gi * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className={g.key === 'brand' ? 'col-span-2 md:col-span-1' : ''}
                  >
                    <p className="mb-3 text-[11px] font-bold">{g.title}</p>
                    <ul className={`grid gap-x-4 gap-y-1.5 text-[11px] ${g.key === 'brand' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <li>
                        <Opt active={!filters[g.key]} onClick={() => setFilters({ ...filters, [g.key]: '' })} label="Semua" n={g.total} />
                      </li>
                      {g.options.map((o) => (
                        <li key={o.value}>
                          <Opt
                            active={filters[g.key] === o.value}
                            disabled={o.n === 0}
                            onClick={() => setFilters({ ...filters, [g.key]: filters[g.key] === o.value ? '' : o.value })}
                            label={o.value}
                            n={o.n}
                          />
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>

              <div className="mt-8 flex items-center justify-between gap-3 border-t border-black/20 pt-4">
                <button onClick={() => setFilters(EMPTY_FILTERS)} className="text-[11px] font-semibold underline underline-offset-2 disabled:opacity-40" disabled={!activeCount(filters)}>
                  reset filter
                </button>
                <button onClick={onClose} className="btn btn-ink">
                  tampilkan {result} barang
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Opt({ active, disabled, onClick, label, n }: { active: boolean; disabled?: boolean; onClick: () => void; label: string; n: number }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`group relative text-left transition disabled:opacity-35 ${active ? 'font-bold' : 'hover:opacity-70'}`}
    >
      <span className={`bg-[length:0%_1px] bg-left-bottom bg-no-repeat bg-gradient-to-r from-ink to-ink transition-[background-size] duration-300 ${active ? 'bg-[length:100%_1px]' : 'group-hover:bg-[length:100%_1px]'}`}>
        {label}
      </span>{' '}
      <span className="text-[9px] opacity-70">({n})</span>
    </button>
  );
}
