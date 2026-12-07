'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Product } from '@/lib/types';
import { ProductCanvas } from './ProductCanvas';
import { ProductDetail } from './ProductDetail';
import { activeCount, applyFilters, EMPTY_FILTERS, FilterPanel, type Filters } from './FilterPanel';
import { useCart, useToast } from '../providers';

export function PosView({ products }: { products: Product[] }) {
  const cart = useCart();
  const toast = useToast();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sel, setSel] = useState<{ product: Product; origin: DOMRect } | null>(null);
  const [dim, setDim] = useState(false);

  const filtered = useMemo(() => applyFilters(products, filters), [products, filters]);
  const resetKey = useMemo(() => filtered.map((p) => p.id).join(','), [filtered]);
  const nActive = activeCount(filters);

  // data stok terbaru (setelah transaksi / router.refresh) untuk panel detail
  const selProduct = sel ? products.find((p) => p.id === sel.product.id) ?? sel.product : null;

  const open = useCallback((p: Product, rect: DOMRect) => {
    setSel({ product: p, origin: rect });
    setDim(true);
  }, []);

  /* ------------- pemindai barcode / ketik SKU + Enter, dan "/" untuk cari ------------- */
  const buf = useRef({ s: '', t: 0 });
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '/' && !sel && !cart.open) {
        e.preventDefault();
        setFilterOpen(true);
        return;
      }
      const now = performance.now();
      if (now - buf.current.t > 600) buf.current.s = '';
      buf.current.t = now;
      if (e.key === 'Enter') {
        const code = buf.current.s.trim().toUpperCase();
        buf.current.s = '';
        if (code.length < 3) return;
        const p = products.find((x) => x.sku.toUpperCase() === code);
        if (p) {
          if (cart.add(p, 1)) toast(`${p.name} masuk keranjang`, 'ok');
        } else toast(`SKU ${code} tidak ditemukan`, 'err');
      } else if (e.key.length === 1) {
        buf.current.s += e.key;
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [products, cart, toast, sel]);

  return (
    <main className="fixed inset-0 overflow-hidden bg-canvas">
      <ProductCanvas products={filtered} onOpen={open} hiddenId={sel?.product.id ?? null} dim={dim} resetKey={resetKey} />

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

      {/* tombol filter */}
      <motion.div
        className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 sm:bottom-7"
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: sel ? 90 : 0, opacity: sel ? 0 : 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: sel ? 0 : 0.35 }}
      >
        <button onClick={() => setFilterOpen(true)} className="btn btn-accent h-9 gap-2 rounded-[10px] px-4 text-[11px]">
          <svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M1 1h10M3 5h6M5 9h2" />
          </svg>
          filter
          {nActive > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[9px] text-accent">{nActive}</span>}
        </button>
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
        tekan <kbd className="font-semibold text-ink/70">/</kbd> untuk cari · scan / ketik SKU + Enter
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

      <FilterPanel open={filterOpen} onClose={() => setFilterOpen(false)} products={products} filters={filters} setFilters={setFilters} />
    </main>
  );
}
