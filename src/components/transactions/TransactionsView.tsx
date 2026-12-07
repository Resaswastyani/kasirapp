'use client';

import { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import type { Sale } from '@/lib/types';
import { dateOnly, METHOD_LABEL, rupiah, timeOnly } from '@/lib/format';
import { Modal } from '../ui/Modal';
import { Receipt } from '../Receipt';
import { printReceipt } from '@/lib/print';
import { useApp, useToast } from '../providers';

type Filters = { from: string; to: string; cashier: string; status: string; method: string; q: string };

export function TransactionsView({
  rows, total, sum, page, perPage, filters, cashiers, canSeeAll, canVoid,
}: {
  rows: Sale[]; total: number; sum: number; page: number; perPage: number; filters: Filters;
  cashiers: { id: number; name: string }[]; canSeeAll: boolean; canVoid: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [f, setF] = useState(filters);
  const [detail, setDetail] = useState<Sale | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  const nMore = [f.cashier, f.method, f.status].filter(Boolean).length;

  const go = (next: Partial<Filters> & { page?: number }) => {
    const merged = { ...f, ...next };
    setF(merged);
    const sp = new URLSearchParams();
    Object.entries(merged).forEach(([k, v]) => v && sp.set(k, String(v)));
    if (next.page && next.page > 1) sp.set('page', String(next.page));
    start(() => router.push(`${pathname}?${sp.toString()}`));
  };

  async function openDetail(id: number) {
    setLoadingId(id);
    const res = await fetch(`/api/sales/${id}`);
    const data = await res.json();
    setLoadingId(null);
    if (res.ok) setDetail(data.sale);
  }

  const pages = Math.max(1, Math.ceil(total / perPage));
  const preset = (days: number) => {
    const to = new Date();
    const from = new Date(to.getTime() - (days - 1) * 86400000);
    const iso = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d);
    go({ from: iso(from), to: iso(to), page: 1 });
  };

  return (
    <div className={`transition-opacity ${pending ? 'opacity-60' : ''}`}>
      {/* filter: di mobile cari + rentang cepat selalu tampil, sisanya dilipat */}
      <div className="card fade-up mb-3 flex flex-col gap-3 p-3 sm:p-4 md:flex-row md:flex-wrap md:items-end" style={{ animationDelay: '.15s' }}>
        <form
          onSubmit={(e) => { e.preventDefault(); go({ page: 1 }); }}
          className="field min-w-[180px] md:order-last md:flex-1"
        >
          <span>Cari invoice / pelanggan</span>
          <input type="search" enterKeyHint="search" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} onBlur={() => f.q !== filters.q && go({ page: 1 })} placeholder="INV-…" className="input h-11 md:h-9" />
        </form>
        <div className="flex items-center gap-2 md:contents">
          <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl bg-black/[0.04] p-1 md:order-2 md:flex md:flex-none md:bg-transparent md:p-0 md:pb-0.5">
            {[[1, 'hari ini'], [7, '7 hari'], [30, '30 hari']].map(([d, l]) => (
              <button key={d} onClick={() => preset(Number(d))} className="btn btn-sm btn-ghost px-2 max-md:bg-transparent max-md:hover:bg-white/70">{l}</button>
            ))}
          </div>
          <button
            onClick={() => setMore((v) => !v)}
            aria-expanded={more}
            aria-controls="trx-more"
            className={`btn h-11 shrink-0 gap-1.5 px-3 md:hidden ${more ? 'btn-ink' : 'btn-line'}`}
          >
            <svg width="14" height="12" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M1 1h10M3 5h6M5 9h2" /></svg>
            filter
            {nMore > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] text-white">{nMore}</span>}
          </button>
        </div>
        <div id="trx-more" className={`${more ? 'grid' : 'hidden'} grid-cols-2 gap-3 md:contents`}>
          <label className="field md:order-1 md:w-[150px]"><span>Dari</span>
            <input type="date" value={f.from} max={f.to} onChange={(e) => go({ from: e.target.value, page: 1 })} className="input h-11 md:h-9" />
          </label>
          <label className="field md:order-1 md:w-[150px]"><span>Sampai</span>
            <input type="date" value={f.to} min={f.from} onChange={(e) => go({ to: e.target.value, page: 1 })} className="input h-11 md:h-9" />
          </label>
          {canSeeAll && (
            <label className="field col-span-2 md:order-3 md:w-[160px]"><span>Kasir</span>
              <select value={f.cashier} onChange={(e) => go({ cashier: e.target.value, page: 1 })} className="input h-11 md:h-9">
                <option value="">Semua</option>
                {cashiers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          )}
          <label className="field md:order-3 md:w-[130px]"><span>Metode</span>
            <select value={f.method} onChange={(e) => go({ method: e.target.value, page: 1 })} className="input h-11 md:h-9">
              <option value="">Semua</option>
              {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="field md:order-3 md:w-[130px]"><span>Status</span>
            <select value={f.status} onChange={(e) => go({ status: e.target.value, page: 1 })} className="input h-11 md:h-9">
              <option value="">Semua</option>
              <option value="selesai">Selesai</option>
              <option value="void">Dibatalkan</option>
            </select>
          </label>
        </div>
      </div>

      {/* ringkasan */}
      <div className="fade-up mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3" style={{ animationDelay: '.22s' }}>
        <div className="card col-span-2 p-4 sm:order-2 sm:col-span-1"><p className="label text-muted">Total (selesai)</p><p className="display normal-case mt-2 whitespace-nowrap text-[clamp(26px,8vw,30px)] text-accent tabular">{rupiah(sum)}</p></div>
        <div className="card p-4 sm:order-1"><p className="label text-muted">Jumlah transaksi</p><p className="display mt-2 text-[26px] tabular sm:text-[30px]">{total.toLocaleString('id-ID')}</p></div>
        <div className="card p-4 sm:order-3"><p className="label text-muted">Periode</p><p className="mt-2 text-[12px] font-medium leading-snug sm:mt-3 sm:text-[13px]">{dateOnly(f.from)} — {dateOnly(f.to)}</p></div>
      </div>

      {/* tabel (desktop) */}
      <div className="card fade-up hidden overflow-x-auto thin-scroll md:block" style={{ animationDelay: '.3s' }}>
        <table className="table">
          <thead>
            <tr><th>Invoice</th><th>Waktu</th><th>Kasir</th><th>Pelanggan</th><th className="text-right">Item</th><th>Metode</th><th className="text-right">Total</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={9} className="py-14 text-center text-muted">Tidak ada transaksi pada filter ini.</td></tr>
            )}
            {rows.map((s, i) => (
              <motion.tr
                key={s.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 15) * 0.02 }}
                onClick={() => openDetail(s.id)}
                className="cursor-pointer"
              >
                <td className="font-mono text-[11px]">{s.invoice_no}</td>
                <td className="whitespace-nowrap">{dateOnly(s.created_at)} <span className="text-muted">{timeOnly(s.created_at)}</span></td>
                <td>{s.cashier_name}</td>
                <td className="text-muted">{s.customer_name || '—'}</td>
                <td className="text-right tabular">{s.item_count}</td>
                <td>{METHOD_LABEL[s.payment_method]}</td>
                <td className={`text-right font-semibold tabular ${s.status === 'void' ? 'text-muted line-through' : ''}`}>{rupiah(s.total)}</td>
                <td>
                  <span className={`chip ${s.status === 'void' ? 'bg-accent/12 text-accent' : 'bg-good/12 text-good'}`}>
                    {s.status === 'void' ? '✕ void' : '✓ selesai'}
                  </span>
                </td>
                <td className="text-right text-[11px] text-muted">{loadingId === s.id ? 'memuat…' : 'detail →'}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* kartu (mobile) */}
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.length === 0 && <li className="card py-12 text-center text-[12px] text-muted">Tidak ada transaksi pada filter ini.</li>}
        {rows.map((s) => (
          <li key={s.id}>
            <button
              onClick={() => openDetail(s.id)}
              className={`card flex w-full items-center gap-3 p-4 text-left transition active:scale-[0.99] ${loadingId === s.id ? 'opacity-60' : ''}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate font-mono text-[12px] font-medium">{s.invoice_no}</p>
                  <p className={`shrink-0 text-[15px] font-semibold tabular ${s.status === 'void' ? 'text-muted line-through' : ''}`}>{rupiah(s.total)}</p>
                </div>
                <p className="mt-1 truncate text-[12px] text-muted">{dateOnly(s.created_at)} · {timeOnly(s.created_at)} · {s.cashier_name}</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="truncate text-[12px] text-ink-2">{s.item_count} item · {METHOD_LABEL[s.payment_method]}</p>
                  <span className={`chip shrink-0 ${s.status === 'void' ? 'bg-accent/12 text-accent' : 'bg-good/12 text-good'}`}>
                    {loadingId === s.id ? 'memuat…' : s.status === 'void' ? '✕ void' : '✓ selesai'}
                  </span>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="text-muted">Halaman {page} dari {pages}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => go({ page: page - 1 })} className="btn btn-sm btn-ghost">← sebelumnya</button>
            <button disabled={page >= pages} onClick={() => go({ page: page + 1 })} className="btn btn-sm btn-ghost">berikutnya →</button>
          </div>
        </div>
      )}

      <SaleModal sale={detail} onClose={() => setDetail(null)} canVoid={canVoid} onChanged={(s) => { setDetail(s); router.refresh(); }} />
    </div>
  );
}

function SaleModal({ sale, onClose, canVoid, onChanged }: { sale: Sale | null; onClose: () => void; canVoid: boolean; onChanged: (s: Sale) => void }) {
  const { settings } = useApp();
  const toast = useToast();
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function doVoid() {
    if (!sale) return;
    setBusy(true);
    const res = await fetch(`/api/sales/${sale.id}/void`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return toast(data.error, 'err');
    toast(`${sale.invoice_no} dibatalkan, stok dikembalikan`, 'ok');
    setVoiding(false);
    setReason('');
    onChanged(data.sale);
  }

  return (
    <Modal open={!!sale} onClose={() => { onClose(); setVoiding(false); }} title="Detail transaksi" width={460}>
      {sale && (
        <div>
          <Receipt sale={sale} settings={settings} />
          {sale.status === 'void' && (
            <p className="mt-4 rounded-xl bg-accent/10 p-3 text-[12px] text-accent">
              Dibatalkan oleh {sale.voided_by_name} — “{sale.void_reason}”
            </p>
          )}
          {voiding ? (
            <div className="mt-5 flex flex-col gap-2">
              <label className="field"><span>Alasan pembatalan</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus className="input" placeholder="Mis. salah input barang" />
              </label>
              <p className="text-[11px] text-muted">Stok barang akan dikembalikan otomatis. Tindakan ini tercatat di log aktivitas.</p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <button onClick={() => setVoiding(false)} className="btn btn-line btn-lg">batal</button>
                <button onClick={doVoid} disabled={busy || reason.trim().length < 3} className="btn btn-accent btn-lg">{busy ? 'memproses…' : 'ya, void transaksi'}</button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button onClick={(e) => printReceipt(e.currentTarget.closest('[role="dialog"]')?.querySelector<HTMLElement>('.print-area'))} className="btn btn-line btn-lg">cetak ulang</button>
              {canVoid && sale.status === 'selesai' ? (
                <button onClick={() => setVoiding(true)} className="btn btn-lg bg-accent/10 text-accent hover:bg-accent/20">void transaksi</button>
              ) : (
                <button onClick={onClose} className="btn btn-ink btn-lg">tutup</button>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
