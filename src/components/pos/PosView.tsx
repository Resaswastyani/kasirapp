'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Product } from '@/lib/types';
import { ProductCanvas } from './ProductCanvas';
import { ProductDetail } from './ProductDetail';
import { ProductList, type GroupBy } from './ProductList';
import { activeCount, applyFilters, EMPTY_FILTERS, FilterPanel, type Filters } from './FilterPanel';
import { LabelModal } from '../codes/LabelModal';
import { useCart, useToast } from '../providers';
import { ScanIcon } from '../CartDrawer';

type View = 'list' | 'canvas';
const VIEW_KEY = 'kasira_pos_view';
const GROUP_KEY = 'kasira_pos_group';

export function PosView({ products }: { products: Product[] }) {
  const cart = useCart();
  const toast = useToast();
  const [view, setViewState] = useState<View | null>(null);
  const [groupBy, setGroupByState] = useState<GroupBy>('category');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sel, setSel] = useState<{ product: Product; origin: DOMRect } | null>(null);
  const [dim, setDim] = useState(false);
  const [label, setLabel] = useState<Product | null>(null); // dipertahankan saat modal menutup agar animasi keluar mulus
  const [labelOpen, setLabelOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // tampilan & pengelompokan terakhir disimpan per perangkat (bawaan: daftar per kategori)
  useEffect(() => {
    setViewState(localStorage.getItem(VIEW_KEY) === 'canvas' ? 'canvas' : 'list');
    const g = localStorage.getItem(GROUP_KEY);
    if (g === 'category' || g === 'brand' || g === 'edition') setGroupByState(g);
  }, []);
  const setView = (v: View) => {
    setViewState(v);
    localStorage.setItem(VIEW_KEY, v);
  };
  const setGroupBy = (g: GroupBy) => {
    setGroupByState(g);
    localStorage.setItem(GROUP_KEY, g);
  };

  const filtered = useMemo(() => applyFilters(products, filters), [products, filters]);
  const resetKey = useMemo(() => filtered.map((p) => p.id).join(','), [filtered]);
  const nActive = activeCount(filters);
  const nPanel = nActive - (filters.q.trim() ? 1 : 0); // di tampilan daftar, kata kunci sudah terlihat di kolom cari

  // data stok terbaru (setelah transaksi / router.refresh) untuk panel detail & label
  const selProduct = sel ? products.find((p) => p.id === sel.product.id) ?? sel.product : null;
  const labelProduct = label ? products.find((p) => p.id === label.id) ?? label : null;

  const open = useCallback((p: Product, rect: DOMRect) => {
    setSel({ product: p, origin: rect });
    setDim(true);
  }, []);

  /** SKU hasil pindai / ketikan -> langsung masuk keranjang. */
  const scan = useCallback(
    (raw: string) => {
      const code = raw.trim().toUpperCase();
      if (code.length < 3) return false;
      const p = products.find((x) => x.sku.toUpperCase() === code);
      if (!p) return false;
      if (cart.add(p, 1)) toast(`${p.name} masuk keranjang`, 'ok');
      return true;
    },
    [products, cart, toast],
  );

  /* -------- pemindai barcode/QR (mengetik SKU + Enter) saat tidak ada kolom yang fokus, dan "/" -------- */
  const buf = useRef({ s: '', t: 0 });
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]') || cart.scanOpen) return;
      if (e.key === '/' && !sel && !cart.open) {
        e.preventDefault();
        if (view === 'list') searchRef.current?.focus();
        else setFilterOpen(true);
        return;
      }
      const now = performance.now();
      if (now - buf.current.t > 600) buf.current.s = '';
      buf.current.t = now;
      if (e.key === 'Enter') {
        const code = buf.current.s.trim();
        buf.current.s = '';
        if (code.length < 3) return;
        if (!scan(code)) toast(`SKU ${code.toUpperCase()} tidak ditemukan`, 'err');
      } else if (e.key.length === 1) {
        buf.current.s += e.key;
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [scan, toast, cart.open, cart.scanOpen, sel, view]);

  const filterButton = (compact: boolean) => (
    <button
      onClick={() => setFilterOpen(true)}
      className={`btn btn-accent gap-2 rounded-[10px] text-[11px] ${compact ? 'h-10 px-3 sm:h-9' : 'h-10 px-4 sm:h-9'}`}
      aria-label="Filter"
    >
      <svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M1 1h10M3 5h6M5 9h2" />
      </svg>
      <span className={compact ? 'hidden sm:inline' : ''}>filter</span>
      {(compact ? nPanel : nActive) > 0 && (
        <span className="grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[9px] text-accent">{compact ? nPanel : nActive}</span>
      )}
    </button>
  );

  const scanButton = (
    <button
      onClick={() => cart.setScanOpen(true)}
      className="btn btn-ink h-10 gap-2 rounded-[10px] px-3 text-[11px] sm:h-9"
      aria-label="Scan barcode atau QR"
      title="Scan barcode / QR atau ketik SKU"
    >
      <ScanIcon />
      <span className="hidden sm:inline">scan</span>
    </button>
  );

  const viewToggle = (
    <div className="flex items-center gap-0.5 rounded-[10px] bg-black/[0.05] p-1" role="radiogroup" aria-label="Tampilan">
      {(['list', 'canvas'] as const).map((v) => (
        <button key={v} role="radio" aria-checked={view === v} aria-label={v === 'list' ? 'Tampilan daftar' : 'Tampilan kanvas'} onClick={() => setView(v)} className="relative flex h-8 items-center rounded-md px-3 text-[11px] font-semibold sm:h-7 sm:px-2.5">
          {view === v && <motion.span layoutId="pos-view" className="absolute inset-0 rounded-md bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <span className={`relative flex items-center gap-1.5 ${view === v ? 'text-white' : 'text-ink-2'}`}>
            {v === 'list' ? (
              <svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M1 1h10M1 5h10M1 9h10" /></svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor" aria-hidden><rect width="4.5" height="4.5" rx="1" /><rect x="6.5" width="4.5" height="4.5" rx="1" /><rect y="6.5" width="4.5" height="4.5" rx="1" /><rect x="6.5" y="6.5" width="4.5" height="4.5" rx="1" /></svg>
            )}
            <span className="hidden sm:inline">{v === 'list' ? 'daftar' : 'kanvas'}</span>
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <main className="fixed inset-0 overflow-hidden bg-canvas">
      <AnimatePresence mode="wait" initial={false}>
        {view === 'canvas' && (
          <motion.div key="canvas" className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <ProductCanvas products={filtered} onOpen={open} hiddenId={sel?.product.id ?? null} dim={dim} resetKey={resetKey} />
          </motion.div>
        )}
        {view === 'list' && (
          <motion.div key="list" className="absolute inset-0" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <ProductList
              products={filtered}
              total={products.length}
              query={filters.q}
              setQuery={(q) => setFilters((f) => ({ ...f, q }))}
              onSubmitQuery={scan}
              groupBy={groupBy}
              setGroupBy={setGroupBy}
              onOpen={open}
              onLabel={(p) => {
                setLabel(p);
                setLabelOpen(true);
              }}
              onReset={() => setFilters(EMPTY_FILTERS)}
              hiddenId={sel?.product.id ?? null}
              dim={dim}
              searchRef={searchRef}
              tools={
                <>
                  {scanButton}
                  {filterButton(true)}
                </>
              }
              viewTools={viewToggle}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sel && selProduct && (
          <ProductDetail
            key={sel.product.id + ':' + sel.origin.left}
            product={selProduct}
            origin={sel.origin}
            onClosingStart={() => setDim(false)}
            onClosed={() => setSel(null)}
          />
        )}
      </AnimatePresence>

      {view === 'canvas' && (
        <>
          {/* tombol filter + pilihan tampilan */}
          <motion.div
            className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 sm:bottom-7"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: sel ? 90 : 0, opacity: sel ? 0 : 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: sel ? 0 : 0.35 }}
          >
            {scanButton}
            {filterButton(false)}
            <div className="pill p-0">{viewToggle}</div>
          </motion.div>

          {/* info kecil */}
          <motion.div
            className="pointer-events-none fixed bottom-6 left-6 z-20 hidden text-[10px] leading-relaxed text-ink/45 lg:block"
            initial={{ opacity: 0 }}
            animate={{ opacity: sel ? 0 : 1 }}
            transition={{ delay: sel ? 0 : 1 }}
          >
            seret untuk menjelajah · klik barang untuk detail
            <br />
            tekan <kbd className="font-semibold text-ink/70">/</kbd> untuk cari · scan barcode / QR atau ketik SKU + Enter
          </motion.div>
          {nActive > 0 && !sel && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="pill fixed left-3 top-3 z-30 flex items-center gap-2 px-3 py-2 text-[11px] font-semibold sm:left-5 sm:top-5"
            >
              {filtered.length} barang
              <button onClick={() => setFilters(EMPTY_FILTERS)} className="text-accent">reset</button>
            </motion.div>
          )}
        </>
      )}

      <FilterPanel open={filterOpen} onClose={() => setFilterOpen(false)} products={products} filters={filters} setFilters={setFilters} />
      <LabelModal open={labelOpen && !!labelProduct} onClose={() => setLabelOpen(false)} products={labelProduct ? [labelProduct] : []} />
    </main>
  );
}
