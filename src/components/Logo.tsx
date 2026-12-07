// Logo KASIRA — bintang + wordmark miring dengan pita "point of sale".
// `color` mengganti warna utama, mis. hitam untuk struk printer thermal.
export function Logo({
  className = '',
  tagline = true,
  color = '#e8471c',
  ribbonText = '#f4f1ec',
}: {
  className?: string;
  tagline?: boolean;
  color?: string;
  ribbonText?: string;
}) {
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <svg viewBox="0 0 220 64" className="w-full h-auto" aria-label="KASIRA">
        <path
          d="M30 4l6.2 15.6 16.8 1.8-12.6 11 3.8 16.6L30 40.2 15.8 49l3.8-16.6L7 21.4l16.8-1.8z"
          fill={color}
        />
        <ellipse cx="34" cy="30" rx="30" ry="9" fill="none" stroke={color} strokeWidth="2.4" transform="rotate(-18 34 30)" />
        <text
          x="52"
          y="38"
          fontFamily="var(--font-inter-tight), Arial, sans-serif"
          fontSize="34"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="-1"
          fill={color}
        >
          KASIRA
        </text>
        <rect x="58" y="44" width="150" height="14" rx="1.5" fill={color} transform="skewX(-14)" />
        <text
          x="128"
          y="54.5"
          textAnchor="middle"
          fontFamily="var(--font-inter-tight), Arial, sans-serif"
          fontSize="9"
          fontWeight="800"
          fontStyle="italic"
          letterSpacing="2.4"
          fill={ribbonText}
        >
          POINT · OF · SALE
        </text>
      </svg>
      {tagline && (
        <p className="mt-2 text-center text-[11px] leading-snug text-ink-2/80">
          Setiap barang punya cerita.
          <br />
          Setiap transaksi tercatat.
        </p>
      )}
    </div>
  );
}
