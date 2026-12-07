// Logo merek (semua fiktif, dibuat untuk KASIRA). Dipakai UI (BrandBadge) dan generator
// gambar produk (scripts/gen-art.mjs), jadi berkas ini sengaja tanpa import apa pun.
// `mark` = isi SVG untuk viewBox 0 0 24 24, berwarna currentColor.

export type BrandInfo = {
  name: string;
  color: string;
  /** isi SVG 24×24; null untuk merek yang belum punya logo (pakai inisial) */
  mark: string | null;
  initials: string;
};

const S = 'stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"';

export const BRAND_MARKS: Record<string, { color: string; mark: string }> = {
  // matahari terbenam di atas garis cakrawala
  'sore studio': {
    color: '#b4472f',
    mark: `<path d="M4 15a8 8 0 0 1 16 0z"/><path d="M2 18h20M5.5 21h13" ${S} stroke-width="2"/>`,
  },
  // jam pasir
  'kala works': {
    color: '#1f1f22',
    mark: `<path d="M5.5 2.5h13v2.6c0 2.8-2.4 4.8-4.4 6.9 2 2.1 4.4 4.1 4.4 6.9v2.6h-13v-2.6c0-2.8 2.4-4.8 4.4-6.9-2-2.1-4.4-4.1-4.4-6.9z"/><path d="M8.6 6h6.8M12 13.5v5M9 19.2h6" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round" fill="none"/>`,
  },
  // gapura / pintu
  lawang: {
    color: '#6e1f2c',
    mark: `<path fill-rule="evenodd" d="M4.5 21.5V10a7.5 7.5 0 0 1 15 0v11.5zM9 21.5v-9.6a3 3 0 0 1 6 0v9.6z"/>`,
  },
  // daun
  teduh: {
    color: '#5e7a4a',
    mark: `<path d="M20.5 3.5C10.5 3.5 4 8.6 4 15.6c0 1.6.3 3 .9 4.4 1.2-4.8 4.6-8.7 9.4-10.9-3.9 2.8-6.6 6.6-7.8 11.1 8.6.1 14-6.5 14-16.7z"/>`,
  },
  // matahari bersinar
  baskara: {
    color: '#e8571f',
    mark: `<circle cx="12" cy="12" r="4.8"/><path d="M12 1.6v3.2M12 19.2v3.2M1.6 12h3.2M19.2 12h3.2M4.6 4.6l2.3 2.3M17.1 17.1l2.3 2.3M4.6 19.4l2.3-2.3M17.1 6.9l2.3-2.3" ${S} stroke-width="2.1"/>`,
  },
  // pohon cemara
  'rimba gear': {
    color: '#1e4d58',
    mark: `<path d="M12 1.5l5.8 8.3h-2.7l4.8 6.7h-3.2l3.8 5H3.5l3.8-5H4.1l4.8-6.7H6.2z"/>`,
  },
  // pulau di tengah ombak
  'nusa supply': {
    color: '#2f5d8a',
    mark: `<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM3.6 14.2c1.6 0 2.5-1.3 4.2-1.3s2.6 1.3 4.2 1.3 2.6-1.3 4.2-1.3 2.6 1.3 4.2 1.3v2.2c-1.6 0-2.5-1.3-4.2-1.3s-2.6 1.3-4.2 1.3-2.6-1.3-4.2-1.3-2.6 1.3-4.2 1.3z"/>`,
  },
  // kilau cahaya pagi
  arunika: {
    color: '#c9871f',
    mark: `<path d="M12 1.5c1 6 3.6 9.4 10.5 10.5-6.9 1.1-9.5 4.5-10.5 10.5-1-6-3.6-9.4-10.5-10.5C8.4 10.9 11 7.5 12 1.5z"/>`,
  },
  // gunung & air
  'tanah air': {
    color: '#8a3b2a',
    mark: `<path d="M1.5 16.2l6.8-9.6 4.2 5.8 2.6-3.7 7.4 7.5z"/><path d="M2 20c1.7 0 2.6-1.3 5-1.3s3.3 1.3 5 1.3 2.6-1.3 5-1.3 3.3 1.3 5 1.3" ${S} stroke-width="2"/>`,
  },
  // mata
  senandika: {
    color: '#4b2a5a',
    mark: `<path fill-rule="evenodd" d="M1.2 12C3.8 6.9 7.7 4.6 12 4.6s8.2 2.3 10.8 7.4c-2.6 5.1-6.5 7.4-10.8 7.4S3.8 17.1 1.2 12zM12 7.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4z"/><circle cx="12" cy="12" r="1.9"/>`,
  },
};

// warna cadangan untuk merek baru tanpa logo; dipilih tetap berdasarkan nama
const FALLBACK = ['#3d5a80', '#7a4b2a', '#2f6b4f', '#6b3e75', '#9a3f3f', '#4a5560', '#8a6d1f'];

export function brandInfo(name: string | null | undefined): BrandInfo | null {
  const n = (name ?? '').trim();
  if (!n) return null;
  const words = n.split(/\s+/);
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : n.slice(0, 2)).toUpperCase();
  const known = BRAND_MARKS[n.toLowerCase()];
  if (known) return { name: n, color: known.color, mark: known.mark, initials };
  let h = 0;
  for (const ch of n.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { name: n, color: FALLBACK[h % FALLBACK.length], mark: null, initials };
}
