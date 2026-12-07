import { memo } from 'react';
import { brandInfo } from '@/lib/brands';

/* Logo bulat merek. Merek tanpa logo khusus tampil sebagai inisial berwarna tetap. */
export const BrandBadge = memo(function BrandBadge({
  brand,
  size = 16,
  className = '',
}: {
  brand: string | null | undefined;
  size?: number;
  className?: string;
}) {
  const b = brandInfo(brand);
  if (!b) return null;
  return (
    <span
      title={b.name}
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-full text-white ring-1 ring-black/5 ${className}`}
      style={{ width: size, height: size, background: b.color }}
    >
      {b.mark ? (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          style={{ width: size * 0.62, height: size * 0.62 }}
          // data statis dari src/lib/brands.ts, bukan masukan pengguna
          dangerouslySetInnerHTML={{ __html: b.mark }}
        />
      ) : (
        <span className="font-semibold leading-none tracking-tight" style={{ fontSize: Math.max(7, size * 0.4) }}>
          {b.initials}
        </span>
      )}
    </span>
  );
});

