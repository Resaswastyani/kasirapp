import JsBarcode from 'jsbarcode';
import { create as createQr } from 'qrcode';

/* Barcode (Code 128) dan QR untuk setiap produk. Isinya SKU, jadi pemindai yang
   "mengetik" SKU + Enter langsung menambah barang ke keranjang di layar kasir.
   Murni perhitungan (tanpa DOM), bisa dipakai di server, client, maupun HTML cetak. */

export type CodePath = { size: number; d: string };

const barCache = new Map<string, CodePath>();
const qrCache = new Map<string, CodePath>();

/** Pola batang Code 128 sebagai path SVG. `size` = lebar dalam satuan modul (tinggi 1). */
export function barcodePath(text: string): CodePath {
  const hit = barCache.get(text);
  if (hit) return hit;
  let bits = '';
  try {
    const out: { encodings?: { data: string }[] } = {};
    JsBarcode(out, text, { format: 'CODE128', displayValue: false });
    bits = (out.encodings ?? []).map((e) => e.data).join('');
  } catch {
    bits = '';
  }
  let d = '';
  for (let i = 0; i < bits.length; ) {
    if (bits[i] !== '1') {
      i++;
      continue;
    }
    let j = i;
    while (bits[j] === '1') j++;
    d += `M${i} 0h${j - i}v1h-${j - i}z`;
    i = j;
  }
  const r = { size: bits.length, d };
  barCache.set(text, r);
  return r;
}

/** Modul QR (koreksi galat M) sebagai path SVG. `size` = jumlah modul per sisi. */
export function qrPath(text: string): CodePath {
  const hit = qrCache.get(text);
  if (hit) return hit;
  const { size, data } = createQr(text || ' ', { errorCorrectionLevel: 'M' }).modules;
  let d = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; ) {
      if (!data[y * size + x]) {
        x++;
        continue;
      }
      let j = x;
      while (j < size && data[y * size + j]) j++;
      d += `M${x} ${y}h${j - x}v1h-${j - x}z`;
      x = j;
    }
  }
  const r = { size, d };
  qrCache.set(text, r);
  return r;
}

/** Zona sepi (quiet zone) wajib agar mudah dipindai. */
export const BAR_QUIET = 10;
export const QR_QUIET = 2;

export function barcodeSvg(text: string, attrs = ''): string {
  const { size, d } = barcodePath(text);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-BAR_QUIET} 0 ${size + BAR_QUIET * 2} 1" preserveAspectRatio="none" shape-rendering="crispEdges" ${attrs}><path d="${d}" fill="#000"/></svg>`;
}

export function qrSvg(text: string, attrs = ''): string {
  const { size, d } = qrPath(text);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-QR_QUIET} ${-QR_QUIET} ${size + QR_QUIET * 2} ${size + QR_QUIET * 2}" shape-rendering="crispEdges" ${attrs}><path d="${d}" fill="#000"/></svg>`;
}
