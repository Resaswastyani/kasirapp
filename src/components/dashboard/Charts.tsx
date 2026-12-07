'use client';

import { useState } from 'react';
import { num, rupiah, rupiahShort } from '@/lib/format';

/* Grafik satu seri: warna aksen (#e8471c, lolos validasi kontras pada permukaan kartu).
   Garis bantu samar, ujung batang membulat 4px menempel di garis dasar, celah 2px antar batang,
   tooltip saat hover, dan tabel tersembunyi untuk pembaca layar. */

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

type Bar = { key: string; label: string; value: number; sub?: string; tip: string };

export function BarChart({
  data,
  height = 220,
  format: fmt = 'rupiah',
  caption,
  labelEvery = 1,
}: {
  data: Bar[];
  height?: number;
  format?: 'rupiah' | 'count';
  caption: string;
  labelEvery?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const format = fmt === 'count' ? (n: number) => num(Math.round(n)) : rupiahShort;
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const W = 100; // persen
  const gap = data.length > 20 ? 2 : 4; // px celah antar batang

  return (
    <figure className="relative">
      <div className="flex" style={{ height }}>
        {/* sumbu y */}
        <div className="relative mr-2 w-12 shrink-0 text-right text-[10px] text-muted tabular">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (t / max) * 100}%` }}>
              {format(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-dashed border-black/10" style={{ top: `${100 - (t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end" style={{ gap }} onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => {
              const h = (d.value / max) * 100;
              return (
                <div
                  key={d.key}
                  className="group relative flex h-full flex-1 cursor-default items-end"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  tabIndex={0}
                  aria-label={d.tip}
                >
                  <div
                    className={`w-full rounded-t-[4px] transition-[background-color,height] duration-500 ease-[cubic-bezier(.16,1,.3,1)] ${
                      hover === null || hover === i ? 'bg-accent' : 'bg-accent/35'
                    }`}
                    style={{ height: `${Math.max(h, d.value > 0 ? 1.5 : 0)}%` }}
                  />
                </div>
              );
            })}
          </div>
          {hover !== null && data[hover] && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[11px] text-white shadow-lg"
              style={{
                left: `${((hover + 0.5) / data.length) * W}%`,
                bottom: `${Math.min(88, (data[hover]!.value / max) * 100) + 4}%`,
              }}
            >
              <p className="font-semibold">{data[hover]!.label}</p>
              <p className="text-white/75">{data[hover]!.tip}</p>
            </div>
          )}
        </div>
      </div>
      {/* sumbu x */}
      <div className="ml-14 mt-2 flex text-[10px] text-muted" style={{ gap }}>
        {data.map((d, i) => (
          <span key={d.key} className="flex-1 truncate text-center">
            {i % labelEvery === 0 || i === data.length - 1 ? d.sub ?? d.label : ''}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}><th>{d.label}</th><td>{d.tip}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Daftar batang horizontal berlabel — untuk peringkat (produk, kasir, metode bayar). */
export function BarList({
  rows,
  empty = 'Belum ada data',
}: {
  rows: { key: string | number; label: React.ReactNode; value: number; display: string; sub?: string }[];
  empty?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  if (!rows.length || max === 0) return <p className="py-6 text-center text-[12px] text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <li key={r.key} className="fade-up" style={{ animationDelay: `${0.1 + i * 0.05}s` }}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-[12px]">
            <span className="min-w-0 truncate font-medium">{r.label}</span>
            <span className="shrink-0 tabular">
              {r.display}
              {r.sub && <span className="ml-1.5 text-[10px] text-muted">{r.sub}</span>}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
            <div
              className="h-full origin-left rounded-full bg-accent"
              style={{ width: `${(r.value / max) * 100}%`, animation: `bar-grow 1s cubic-bezier(.16,1,.3,1) ${0.15 + i * 0.05}s both` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Delta({ cur, prev }: { cur: number; prev: number }) {
  if (!prev) return <span className="text-[11px] text-muted">belum ada pembanding</span>;
  const d = ((cur - prev) / prev) * 100;
  const up = d >= 0;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-tight">
      <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-0.5 font-semibold ${up ? 'bg-good/12 text-good' : 'bg-accent/12 text-accent'}`}>
        <span aria-hidden className="text-[8px]">{up ? '▲' : '▼'}</span>
        <span className="sr-only">{up ? 'naik' : 'turun'}</span>
        {Math.abs(d).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%
      </span>
      <span className="whitespace-nowrap text-muted">vs periode lalu</span>
    </span>
  );
}

export { num, rupiah };
