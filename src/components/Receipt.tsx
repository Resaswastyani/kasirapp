'use client';

import type { Sale, StoreSettings } from '@/lib/types';
import { dateTime, METHOD_LABEL, rupiah } from '@/lib/format';
import { Logo } from './Logo';

/** Kebijakan toko yang selalu tercetak di struk. */
export const RETURN_POLICY = 'Barang yang sudah dibeli tidak dapat dikembalikan.';

/** Struk belanja — tampil di layar & siap dicetak (printer thermal 80mm). */
export function Receipt({ sale, settings }: { sale: Sale; settings: StoreSettings }) {
  const Row = ({ l, r, b = false }: { l: React.ReactNode; r: React.ReactNode; b?: boolean }) => (
    <div className={`flex justify-between gap-3 ${b ? 'font-bold' : ''}`}>
      <span>{l}</span>
      <span className="tabular text-right">{r}</span>
    </div>
  );
  return (
    <div className="print-area relative mx-auto w-full max-w-[340px] bg-white px-5 py-6 font-mono text-[11.5px] leading-[1.55] text-black shadow-[0_20px_40px_-24px_rgba(0,0,0,.35)]">
      {sale.status === 'void' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="rotate-[-18deg] rounded border-4 border-accent px-4 py-1 font-sans text-3xl font-black tracking-widest text-accent/80">
            VOID
          </span>
        </div>
      )}
      <div className="text-center">
        {/* logo hitam-putih agar tajam di printer thermal */}
        <Logo tagline={false} color="#000" ribbonText="#fff" className="mx-auto mb-2 w-[150px]" />
        <p className="font-sans text-[15px] font-black italic tracking-tight">{settings.store_name}</p>
        {settings.address && <p>{settings.address}</p>}
        {settings.phone && <p>Telp. {settings.phone}</p>}
      </div>
      <div className="my-3 border-t border-dashed border-black/50" />
      <Row l="No" r={sale.invoice_no} />
      <Row l="Waktu" r={dateTime(sale.created_at)} />
      <Row l="Kasir" r={sale.cashier_name} />
      {sale.customer_name && <Row l="Pelanggan" r={sale.customer_name} />}
      <div className="my-3 border-t border-dashed border-black/50" />
      {sale.items?.map((it) => (
        <div key={it.id} className="mb-1.5">
          <p>{it.name}</p>
          <Row l={`  ${it.qty} × ${rupiah(it.price).replace('Rp ', '')}`} r={rupiah(it.subtotal).replace('Rp ', '')} />
        </div>
      ))}
      <div className="my-3 border-t border-dashed border-black/50" />
      <Row l="Subtotal" r={rupiah(sale.subtotal)} />
      {sale.discount > 0 && <Row l="Diskon" r={`-${rupiah(sale.discount)}`} />}
      {sale.tax > 0 && <Row l={`PPN ${settings.tax_rate}%`} r={rupiah(sale.tax)} />}
      <div className="my-1.5" />
      <Row l="TOTAL" r={rupiah(sale.total)} b />
      <Row l={METHOD_LABEL[sale.payment_method]} r={rupiah(sale.paid)} />
      {sale.payment_method === 'tunai' && <Row l="Kembali" r={rupiah(sale.change_amount)} />}
      {sale.note && (
        <>
          <div className="my-3 border-t border-dashed border-black/50" />
          <p>Catatan: {sale.note}</p>
        </>
      )}
      <div className="my-3 border-t border-dashed border-black/50" />
      <p className="mx-auto max-w-[240px] text-center font-bold uppercase leading-snug">{RETURN_POLICY}</p>
      <div className="my-3 border-t border-dashed border-black/50" />
      <p className="text-center">{settings.receipt_footer}</p>
      <p className="mt-1 text-center text-[9px] opacity-60">dicetak via KASIRA</p>
    </div>
  );
}
