'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Sale, StoreSettings } from '@/lib/types';
import { Receipt } from '../Receipt';
import { useApp, useToast } from '../providers';

export function SettingsView({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const toast = useToast();
  const { setSettings, user } = useApp();
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch('/api/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(s) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return toast(data.error, 'err');
    setSettings(data.settings);
    toast('Pengaturan disimpan', 'ok');
    router.refresh();
  }

  const sub = 349000 + 2 * 79000;
  const tax = Math.round((sub * (Number(s.tax_rate) || 0)) / 100);
  const sample: Sale = {
    id: 0, invoice_no: 'INV-CONTOH-00001', cashier_id: user.uid, cashier_name: user.name,
    subtotal: sub, discount: 0, tax, total: sub + tax, payment_method: 'tunai', paid: 600000, change_amount: 600000 - sub - tax,
    customer_name: '', note: '', status: 'selesai', void_reason: null, voided_by_name: null, voided_at: null,
    created_at: new Date().toISOString(), item_count: 3,
    items: [
      { id: 1, product_id: null, name: 'Rugby Garis Lawang', price: 349000, qty: 1, subtotal: 349000 },
      { id: 2, product_id: null, name: 'Kaos Kaki Tiga Warna', price: 79000, qty: 2, subtotal: 158000 },
    ],
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      <form onSubmit={save} className="card fade-up grid grid-cols-2 gap-4 p-4 sm:p-7" style={{ animationDelay: '.15s' }}>
        <label className="field col-span-2"><span>Nama toko</span>
          <input value={s.store_name} onChange={(e) => setS({ ...s, store_name: e.target.value })} required className="input" />
        </label>
        <label className="field col-span-2"><span>Alamat</span>
          <input value={s.address} onChange={(e) => setS({ ...s, address: e.target.value })} className="input" />
        </label>
        <label className="field"><span>Telepon</span>
          <input value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} className="input" />
        </label>
        <label className="field"><span>PPN / pajak (%)</span>
          <input type="number" min={0} max={100} step="0.5" value={s.tax_rate} onChange={(e) => setS({ ...s, tax_rate: Number(e.target.value) })} className="input tabular" />
        </label>
        <label className="field col-span-2"><span>Pesan di bawah struk</span>
          <textarea value={s.receipt_footer} onChange={(e) => setS({ ...s, receipt_footer: e.target.value })} className="input" maxLength={200} />
        </label>
        <div className="col-span-2 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-muted">Pajak diterapkan pada transaksi baru. Transaksi lama tidak berubah.</p>
          <button disabled={busy} className="btn btn-accent btn-lg w-full sm:w-auto">{busy ? 'menyimpan…' : 'simpan pengaturan'}</button>
        </div>
      </form>
      <div className="fade-up" style={{ animationDelay: '.25s' }}>
        <p className="label mb-3 text-muted">Pratinjau struk</p>
        <Receipt sale={sample} settings={{ ...s, tax_rate: Number(s.tax_rate) || 0 }} />
      </div>
    </div>
  );
}
