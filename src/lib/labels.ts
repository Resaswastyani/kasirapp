import type { Product } from './types';
import { barcodeSvg, qrSvg } from './codes';
import { rupiah } from './format';

/* Label harga/barcode untuk ditempel di barang. HTML yang sama dipakai untuk pratinjau
   (iframe srcdoc) dan untuk dicetak, jadi yang terlihat = yang tercetak.
   - a4   : kertas A4, 3 kolom × 7 baris (63,5 × 38,1 mm, ukuran lembar label umum)
   - roll : printer label/thermal, satu stiker 50 × 30 mm per halaman */

export type LabelLayout = 'a4' | 'roll';
export type LabelItem = { product: Pick<Product, 'name' | 'sku' | 'price' | 'brand' | 'size'>; copies: number };

export const LAYOUTS: Record<LabelLayout, { title: string; sub: string; perPage: number }> = {
  a4: { title: 'Kertas A4', sub: '3 × 7 label · 63,5 × 38,1 mm', perPage: 21 },
  roll: { title: 'Stiker roll', sub: '50 × 30 mm · printer label', perPage: 1 },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function label(p: LabelItem['product'], store: string) {
  const meta = [p.brand, p.size].filter(Boolean).join(' · ');
  return `<div class="label">
  <div class="txt">
    <p class="store">${esc(store)}</p>
    <p class="name">${esc(p.name)}</p>
    ${meta ? `<p class="meta">${esc(meta)}</p>` : ''}
    <p class="price">${esc(rupiah(p.price))}</p>
    <div class="bar">${barcodeSvg(p.sku, 'class="bars"')}<p class="sku">${esc(p.sku)}</p></div>
  </div>
  ${qrSvg(p.sku, 'class="qr"')}
</div>`;
}

const CSS: Record<LabelLayout, string> = {
  a4: `
@page { size: A4; margin: 0; }
.page { width: 210mm; height: 297mm; padding: 15.1mm 7.2mm 0; display: grid;
  grid-template-columns: repeat(3, 63.5mm); grid-auto-rows: 38.1mm; column-gap: 2.5mm; align-content: start; }
.label { padding: 2.6mm 2.8mm; outline: 0.2mm dashed #c9c9c9; outline-offset: -0.1mm; }
.store { font-size: 5.5pt; }
.name { font-size: 8pt; -webkit-line-clamp: 2; }
.meta { font-size: 6pt; }
.price { font-size: 10pt; }
.bars { height: 8mm; }
.sku { font-size: 6pt; }
.qr { width: 19mm; height: 19mm; }`,
  roll: `
@page { size: 50mm 30mm; margin: 0; }
.page { width: 50mm; height: 30mm; }
.label { width: 50mm; height: 30mm; padding: 1.8mm 2mm; }
.store { font-size: 4.8pt; }
.name { font-size: 6.8pt; -webkit-line-clamp: 1; }
.meta { display: none; }
.price { font-size: 8.5pt; }
.bars { height: 6.5mm; }
.sku { font-size: 5pt; }
.qr { width: 15mm; height: 15mm; }`,
};

/** Dokumen HTML lengkap berisi semua label. `maxPages` membatasi pratinjau. */
export function labelsHtml(items: LabelItem[], layout: LabelLayout, store: string, maxPages = Infinity): string {
  const all: string[] = [];
  for (const it of items) for (let i = 0; i < Math.max(0, it.copies); i++) all.push(label(it.product, store));
  const per = LAYOUTS[layout].perPage;
  const pages: string[] = [];
  for (let i = 0; i < all.length && pages.length < maxPages; i += per) pages.push(`<section class="page">${all.slice(i, i + per).join('')}</section>`);
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Label produk</title><style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #e9e9e7; font-family: Arial, Helvetica, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { padding: 6mm; display: flex; flex-direction: column; align-items: center; gap: 6mm; }
.page { background: #fff; box-shadow: 0 6px 24px -10px rgba(0,0,0,.35); overflow: hidden; break-after: page; }
.label { display: flex; gap: 2mm; align-items: center; overflow: hidden; height: 100%; }
.txt { flex: 1; min-width: 0; display: flex; flex-direction: column; height: 100%; }
.store { text-transform: uppercase; letter-spacing: .12em; font-weight: 700; color: #555; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.name { font-weight: 700; line-height: 1.15; margin-top: .4mm; display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
.meta { color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: .3mm; }
.price { font-weight: 700; margin-top: .6mm; }
.bar { margin-top: auto; }
.bars { display: block; width: 100%; }
.sku { font-family: Consolas, 'Courier New', monospace; letter-spacing: .18em; text-align: center; margin-top: .3mm; }
.qr { flex-shrink: 0; }
${CSS[layout]}
@media print {
  html, body { background: #fff; }
  body { padding: 0; display: block; }
  .page { box-shadow: none; }
  .page:last-child { break-after: auto; }
}
</style></head><body>${pages.join('') || '<p style="font:12px Arial;color:#777">Tidak ada label.</p>'}</body></html>`;
}

/** Cetak lewat iframe tersembunyi agar aturan cetak struk di aplikasi tidak ikut terpakai. */
export function printLabels(html: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(frame);
  const cleanup = () => setTimeout(() => frame.remove(), 500);
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return cleanup();
    w.addEventListener('afterprint', cleanup);
    w.focus();
    w.print();
    setTimeout(cleanup, 60_000);
  };
  frame.srcdoc = html;
}
