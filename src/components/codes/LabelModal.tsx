'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/lib/types';
import { LAYOUTS, labelsHtml, printLabels, type LabelLayout } from '@/lib/labels';
import { rupiah } from '@/lib/format';
import { Modal } from '../ui/Modal';
import { useApp, useToast } from '../providers';
import { CodeCard } from './Codes';

const MM = 96 / 25.4; // px per mm
const PAGE_MM: Record<LabelLayout, { w: number; h: number }> = { a4: { w: 210, h: 297 }, roll: { w: 50, h: 30 } };
const PREVIEW_PAGES: Record<LabelLayout, number> = { a4: 1, roll: 3 };
const MAX_LABELS = 1000;

/** Pratinjau & cetak label barcode/QR untuk satu atau banyak produk. */
export function LabelModal({ open, onClose, products }: { open: boolean; onClose: () => void; products: Product[] }) {
  const { settings } = useApp();
  const toast = useToast();
  const single = products.length === 1 ? products[0]! : null;
  const [layout, setLayout] = useState<LabelLayout>('a4');
  const [copies, setCopies] = useState(1);
  const [byStock, setByStock] = useState(false);

  // atur ulang jumlah setiap kali dibuka untuk produk yang berbeda
  const key = products.map((p) => p.id).join(',');
  const [lastKey, setLastKey] = useState<string | null>(null);
  if (open && lastKey !== key) {
    setLastKey(key);
    setCopies(1);
    setByStock(false);
  }
  if (!open && lastKey !== null) setLastKey(null);

  useEffect(() => {
    const v = localStorage.getItem('kasira_label_layout');
    if (v === 'a4' || v === 'roll') setLayout(v);
  }, []);
  const pick = (l: LabelLayout) => {
    setLayout(l);
    localStorage.setItem('kasira_label_layout', l);
  };

  const store = settings.store_name || 'KASIRA';
  const items = useMemo(
    () => products.map((p) => ({ product: p, copies: byStock ? Math.max(0, p.stock) : copies })),
    [products, copies, byStock],
  );
  const total = items.reduce((s, i) => s + i.copies, 0);
  const perPage = LAYOUTS[layout].perPage;
  const pagesTotal = Math.ceil(total / perPage);
  const previewPages = Math.max(1, Math.min(PREVIEW_PAGES[layout], pagesTotal));
  const preview = useMemo(() => (open ? labelsHtml(items, layout, store, PREVIEW_PAGES[layout]) : ''), [open, items, layout, store]);

  // skala pratinjau mengikuti lebar kotak
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(600);
  useEffect(() => {
    if (!open) return;
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setBoxW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  const docW = (PAGE_MM[layout].w + 12) * MM;
  const docH = (previewPages * PAGE_MM[layout].h + (previewPages - 1) * 6 + 12) * MM;
  const s = Math.min(layout === 'roll' ? 1.7 : 1, (boxW - 8) / docW);

  function print() {
    if (!total) return;
    if (total > MAX_LABELS) return toast(`Maksimal ${MAX_LABELS} label sekali cetak (sekarang ${total})`, 'err');
    printLabels(labelsHtml(items, layout, store));
  }

  async function copySku() {
    if (!single) return;
    try {
      await navigator.clipboard.writeText(single.sku);
      toast(`SKU ${single.sku} disalin`, 'ok');
    } catch {
      toast('Tidak bisa menyalin', 'err');
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={single ? 'Label produk' : 'Cetak label'} width={720}>
      {single ? (
        <div className="mb-6 grid items-center gap-4 sm:grid-cols-[1fr_300px]">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-tight">{single.name}</p>
            <p className="mt-0.5 text-[11px] text-muted">
              {[single.brand, single.category, single.size].filter(Boolean).join(' · ')}
            </p>
            <p className="display normal-case mt-3 text-[26px] tabular">{rupiah(single.price)}</p>
            <p className="mt-2 text-[11px] text-ink-2">
              Pindai barcode atau QR di layar kasir untuk langsung menambah barang ini ke keranjang.
            </p>
            <button onClick={copySku} className="mt-2 text-[11px] font-semibold text-accent">salin SKU</button>
          </div>
          <CodeCard sku={single.sku} />
        </div>
      ) : (
        <p className="mb-5 text-[12px] text-ink-2">
          {products.length} produk dipilih. Setiap label berisi nama, harga, barcode, dan QR dari SKU produk.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="label mb-2 text-muted">ukuran label</p>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(LAYOUTS) as LabelLayout[]).map((l) => (
              <button
                key={l}
                onClick={() => pick(l)}
                className={`rounded-xl px-3 py-2.5 text-left transition ${layout === l ? 'bg-ink text-white' : 'bg-white/60 hover:bg-white'}`}
              >
                <span className="block text-[12px] font-semibold">{LAYOUTS[l].title}</span>
                <span className="block text-[10px] opacity-70">{LAYOUTS[l].sub}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="label mb-2 text-muted">jumlah{single ? '' : ' per produk'}</p>
          <div className="flex flex-wrap items-center gap-2">
            <div className={`flex h-[46px] items-center rounded-xl bg-white/70 ${byStock ? 'opacity-40' : ''}`}>
              <button disabled={byStock} onClick={() => setCopies((c) => Math.max(1, c - 1))} className="h-full w-10 text-[16px] transition hover:text-accent" aria-label="Kurangi">−</button>
              <input
                value={copies}
                disabled={byStock}
                onChange={(e) => setCopies(Math.min(500, Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1)))}
                inputMode="numeric"
                className="w-10 bg-transparent text-center text-[13px] font-semibold tabular outline-none"
                aria-label="Jumlah label"
              />
              <button disabled={byStock} onClick={() => setCopies((c) => Math.min(500, c + 1))} className="h-full w-10 text-[16px] transition hover:text-accent" aria-label="Tambah">+</button>
            </div>
            <button
              onClick={() => setByStock((v) => !v)}
              className={`h-[46px] rounded-xl px-3.5 text-[12px] font-semibold transition ${byStock ? 'bg-ink text-white' : 'bg-white/60 hover:bg-white'}`}
            >
              sesuai stok
            </button>
          </div>
        </div>
      </div>

      <p className="label mb-2 mt-6 text-muted">
        pratinjau
        {pagesTotal > previewPages && (
          <span className="normal-case tracking-normal"> · {previewPages} dari {pagesTotal} {layout === 'a4' ? 'halaman' : 'stiker'}</span>
        )}
      </p>
      <div ref={boxRef} className="thin-scroll max-h-[340px] overflow-y-auto rounded-xl bg-soft p-1">
        <div className="mx-auto overflow-hidden" style={{ width: docW * s, height: docH * s }}>
          <iframe
            title="Pratinjau label"
            srcDoc={preview}
            tabIndex={-1}
            className="pointer-events-none origin-top-left border-0"
            style={{ width: docW, height: docH, transform: `scale(${s})` }}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-[11px] text-muted tabular">
          {total} label · {layout === 'a4' ? `${pagesTotal} halaman A4` : `${total} stiker`}
        </span>
        <button onClick={onClose} className="btn btn-line btn-lg">tutup</button>
        <button onClick={print} disabled={!total} className="btn btn-accent btn-lg">cetak {total} label</button>
      </div>
    </Modal>
  );
}
