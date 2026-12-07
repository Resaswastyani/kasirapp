const TZ = 'Asia/Jakarta';

const idr = new Intl.NumberFormat('id-ID');

export function rupiah(n: number | null | undefined): string {
  return 'Rp ' + idr.format(Math.round(Number(n) || 0));
}

/** Rp 1,2 jt / Rp 850 rb — untuk angka ringkas di dashboard. */
export function rupiahShort(n: number): string {
  const v = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (v >= 1_000_000_000) return `${sign}Rp ${(v / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (v >= 1_000_000) return `${sign}Rp ${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (v >= 1_000) return `${sign}Rp ${Math.round(v / 1_000).toLocaleString('id-ID')} rb`;
  return `${sign}Rp ${v}`;
}

export function num(n: number): string {
  return idr.format(n);
}

export function dateTime(d: string | Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(d));
}

export function dateOnly(d: string | Date): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(d));
}

export function timeOnly(d: string | Date): string {
  return new Intl.DateTimeFormat('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(d));
}

export function relative(d: string | Date | null): string {
  if (!d) return 'belum pernah';
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  if (diff < 60) return 'baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} hari lalu`;
  return dateOnly(d);
}

/** Tanggal hari ini (YYYY-MM-DD) di zona Asia/Jakarta. */
export function todayISO(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

export const METHOD_LABEL: Record<string, string> = {
  tunai: 'Tunai',
  qris: 'QRIS',
  debit: 'Debit',
  transfer: 'Transfer',
};

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
}
