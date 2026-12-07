import { memo } from 'react';
import { BAR_QUIET, barcodePath, QR_QUIET, qrPath } from '@/lib/codes';

/** Barcode Code 128 berisi SKU. Lebar mengikuti className, tinggi diatur lewat className juga. */
export const Barcode = memo(function Barcode({ value, className = '' }: { value: string; className?: string }) {
  const { size, d } = barcodePath(value);
  if (!size) return null;
  return (
    <svg
      viewBox={`${-BAR_QUIET} 0 ${size + BAR_QUIET * 2} 1`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`Barcode ${value}`}
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
});

/** QR berisi SKU. */
export const QrCode = memo(function QrCode({ value, className = '' }: { value: string; className?: string }) {
  const { size, d } = qrPath(value);
  return (
    <svg
      viewBox={`${-QR_QUIET} ${-QR_QUIET} ${size + QR_QUIET * 2} ${size + QR_QUIET * 2}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`QR ${value}`}
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
});

/** Kartu kode: barcode + QR + SKU di atas latar putih (kontras penuh untuk pemindai). */
export function CodeCard({ sku, compact = false }: { sku: string; compact?: boolean }) {
  if (!sku) {
    return (
      <div className="grid place-items-center rounded-xl bg-white/60 px-4 py-6 text-center text-[11px] text-muted">
        Kode & QR muncul setelah SKU terisi
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-3 rounded-xl bg-white text-black ${compact ? 'p-2.5' : 'p-3.5'}`}>
      <div className="min-w-0 flex-1">
        <Barcode value={sku} className={`w-full ${compact ? 'h-10' : 'h-14'}`} />
        <p className="mt-1 text-center font-mono text-[11px] tracking-[0.2em]">{sku}</p>
      </div>
      <QrCode value={sku} className={`shrink-0 ${compact ? 'h-16 w-16' : 'h-[84px] w-[84px]'}`} />
    </div>
  );
}
