// Logo KASIRA: label harga miring + tulisan KASIRA tebal miring + pita "POINT · OF · SALE".
// Lubang tali dan garis barcode pada label memakai fill-rule evenodd, jadi logo tetap
// terbaca di atas warna apa pun (termasuk dicetak hitam di printer thermal) dengan satu warna.

export const TAG_PATH =
  'M15 0H41A4.5 4.5 0 0 1 45.5 4.5V23.5A4.5 4.5 0 0 1 41 28H15L1.6 16.3A3 3 0 0 1 1.6 11.7Z' +
  'M10.5 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' +
  'M19 7h2.6v14H19ZM23.6 7h1.3v14h-1.3ZM26.9 7h2.8v14h-2.8ZM31.7 7h1.3v14h-1.3ZM35 7h1.3v14H35ZM38.3 7h2.4v14h-2.4Z';

export function Logo({
  className = '',
  tagline = true,
  color = '#e8471c',
  ribbonText = '#f4f1ec',
}: {
  className?: string;
  tagline?: boolean;
  /** warna label, tulisan dan pita */
  color?: string;
  /** warna tulisan di dalam pita */
  ribbonText?: string;
}) {
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <svg viewBox="0 0 212 62" className="h-auto w-full" role="img" aria-label="KASIRA Point of Sale">
        <path
          d={TAG_PATH}
          fill={color}
          fillRule="evenodd"
          transform="translate(27 26) rotate(-32) translate(-23 -14)"
        />
        <text
          x="54"
          y="39"
          fontFamily="var(--font-inter-tight), Arial, sans-serif"
          fontSize="38"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="-1.2"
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
        <p className="mt-3 text-center text-[11px] leading-snug text-ink-2/80">
          Setiap barang punya cerita.
          <br />
          Setiap transaksi tercatat.
        </p>
      )}
    </div>
  );
}
