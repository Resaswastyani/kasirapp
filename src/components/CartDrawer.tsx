'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useApp, useCart, useToast } from './providers';
import { Backdrop, Modal, useEscape } from './ui/Modal';
import { Receipt } from './Receipt';
import { ScanModal } from './ScanModal';
import { printReceipt } from '@/lib/print';
import { METHOD_LABEL, rupiah } from '@/lib/format';
import type { PaymentMethod, Sale } from '@/lib/types';
import { BrandBadge } from './BrandBadge';

const METHODS: PaymentMethod[] = ['tunai', 'qris', 'debit', 'transfer'];

export function CartDrawer() {
  const cart = useCart();
  const { settings } = useApp();
  const toast = useToast();
  const router = useRouter();

  const [discMode, setDiscMode] = useState<'rp' | 'pct'>('rp');
  const [discRaw, setDiscRaw] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('tunai');
  const [paidRaw, setPaidRaw] = useState('');
  const [customer, setCustomer] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [sale, setSale] = useState<Sale | null>(null);
  const [extra, setExtra] = useState(false);

  useEscape(cart.open && !sale && !cart.scanOpen, () => cart.setOpen(false));

  const sub = cart.subtotal;
  const discVal = Number(discRaw.replace(/\D/g, '')) || 0;
  const discount = Math.min(sub, discMode === 'pct' ? Math.round((sub * Math.min(discVal, 100)) / 100) : discVal);
  const tax = Math.round(((sub - discount) * settings.tax_rate) / 100);
  const total = sub - discount + tax;
  const paid = Number(paidRaw.replace(/\D/g, '')) || 0;
  const change = paid - total;

  const quick = useMemo(() => {
    if (!total) return [];
    const s = new Set([total, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000]);
    if (total < 100000) s.add(100000);
    return [...s].sort((a, b) => a - b).slice(0, 4);
  }, [total]);

  const canPay = cart.lines.length > 0 && !busy && (method !== 'tunai' || paid >= total);

  async function checkout() {
    if (!canPay) return;
    setBusy(true);
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: cart.lines.map((l) => ({ product_id: l.product.id, qty: l.qty })),
          discount,
          payment_method: method,
          paid: method === 'tunai' ? paid : total,
          customer_name: customer,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Transaksi gagal');
      setSale(data.sale);
      cart.clear();
      setDiscRaw('');
      setPaidRaw('');
      setCustomer('');
      setNote('');
      setMethod('tunai');
      toast(`Transaksi ${data.sale.invoice_no} berhasil`, 'ok');
      router.refresh();
    } catch (e) {
      toast((e as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  }

  const fmtInput = (v: string) => {
    const n = Number(v.replace(/\D/g, ''));
    return n ? n.toLocaleString('id-ID') : '';
  };

  return (
    <>
      <AnimatePresence>
        {cart.open && (
          <>
            <Backdrop onClick={() => cart.setOpen(false)} z={60} strong />
            <motion.aside
              key="drawer"
              initial={{ x: '104%' }}
              animate={{ x: 0 }}
              exit={{ x: '104%' }}
              transition={{ type: 'spring', stiffness: 260, damping: 32 }}
              className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-[480px] flex-col bg-soft shadow-[-30px_0_80px_-30px_rgba(0,0,0,.35)] sm:inset-y-2 sm:right-2 sm:rounded-2xl"
            >
              <header className="flex items-start justify-between px-5 pb-3 pt-5 sm:px-7 sm:pt-7">
                <div>
                  <h2 className="display text-[40px] sm:text-[48px]">
                    <span className="reveal-line"><span>Keranjang</span></span>
                  </h2>
                  <p className="mt-1 text-[11px] text-muted">{cart.count} barang · {cart.lines.length} produk</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => cart.setScanOpen(true)} className="btn btn-sm btn-ink gap-1.5" title="Scan barcode / QR atau ketik SKU">
                    <ScanIcon /> scan
                  </button>
                  {cart.lines.length > 0 && (
                    <button onClick={() => { cart.clear(); toast('Keranjang dikosongkan'); }} className="btn btn-sm btn-line">kosongkan</button>
                  )}
                  <button onClick={() => cart.setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full text-xl transition hover:bg-black/5" aria-label="Tutup">×</button>
                </div>
              </header>

              <div className="thin-scroll flex-1 overflow-y-auto px-5 sm:px-7">
                {cart.lines.length === 0 ? (
                  <div className="grid h-full place-items-center pb-16 text-center">
                    <div>
                      <p className="display text-[28px] text-ink/25">Masih kosong</p>
                      <p className="mt-2 text-[12px] text-muted">Pilih barang di kanvas kasir, lalu tekan “tambah ke keranjang”.</p>
                    </div>
                  </div>
                ) : (
                  <ul className="divide-y divide-line border-y hairline">
                    <AnimatePresence initial={false}>
                      {cart.lines.map((l) => (
                        <motion.li
                          key={l.product.id}
                          layout
                          initial={{ opacity: 0, x: 30 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -30, height: 0 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 36 }}
                          className="flex items-center gap-3 py-3"
                        >
                          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-canvas">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={l.product.image} alt="" className="h-14 w-14 object-contain" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold leading-tight">{l.product.name}</p>
                            <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
                              <BrandBadge brand={l.product.brand} size={13} />
                              <span className="truncate">{l.product.brand || '—'} · {l.product.size}</span>
                            </p>
                            <p className="mt-1 text-[12px] tabular">{rupiah(l.product.price)}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5">
                            <div className="flex items-center rounded-xl bg-white/70 sm:rounded-lg">
                              <button onClick={() => cart.setQty(l.product.id, l.qty - 1)} className="h-9 w-9 text-[16px] transition hover:text-accent sm:h-7 sm:w-7 sm:text-[15px]" aria-label="Kurangi">−</button>
                              <span className="w-6 text-center text-[12px] font-semibold tabular">{l.qty}</span>
                              <button onClick={() => cart.setQty(l.product.id, l.qty + 1)} className="h-9 w-9 text-[16px] transition hover:text-accent sm:h-7 sm:w-7 sm:text-[15px]" aria-label="Tambah">+</button>
                            </div>
                            <p className="text-[12px] font-semibold tabular">{rupiah(l.qty * l.product.price)}</p>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}

                {cart.lines.length > 0 && (
                  <div className="py-4">
                    <button onClick={() => setExtra((v) => !v)} className="label flex w-full items-center justify-between py-2.5 text-ink sm:py-1">
                      pelanggan, diskon & catatan
                      <span className={`text-[14px] font-normal transition-transform duration-300 ${extra ? 'rotate-45' : ''}`}>+</span>
                    </button>
                    <AnimatePresence initial={false}>
                      {extra && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-2 gap-3 pt-3">
                            <label className="field col-span-2"><span>Nama pelanggan</span>
                              <input value={customer} onChange={(e) => setCustomer(e.target.value)} className="input" placeholder="Opsional" />
                            </label>
                            <label className="field col-span-2"><span>Diskon</span>
                              <div className="flex gap-2">
                                <div className="flex rounded-[10px] bg-white/60 p-1">
                                  {(['rp', 'pct'] as const).map((m) => (
                                    <button key={m} onClick={() => setDiscMode(m)} className={`rounded-md px-2.5 text-[11px] font-semibold transition ${discMode === m ? 'bg-ink text-white' : ''}`}>
                                      {m === 'rp' ? 'Rp' : '%'}
                                    </button>
                                  ))}
                                </div>
                                <input value={discMode === 'rp' ? fmtInput(discRaw) : discRaw.replace(/\D/g, '').slice(0, 3)} onChange={(e) => setDiscRaw(e.target.value)} inputMode="numeric" className="input" placeholder="0" />
                              </div>
                            </label>
                            <label className="field col-span-2"><span>Catatan</span>
                              <input value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="Mis. bungkus kado" maxLength={200} />
                            </label>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {cart.lines.length > 0 && (
                <footer className="border-t hairline px-5 pb-5 pt-4 sm:px-7 sm:pb-7">
                  <div className="space-y-1 text-[12px]">
                    <div className="flex justify-between text-muted"><span>Subtotal</span><span className="tabular">{rupiah(sub)}</span></div>
                    {discount > 0 && <div className="flex justify-between text-muted"><span>Diskon</span><span className="tabular">−{rupiah(discount)}</span></div>}
                    {settings.tax_rate > 0 && <div className="flex justify-between text-muted"><span>PPN {settings.tax_rate}%</span><span className="tabular">{rupiah(tax)}</span></div>}
                  </div>
                  <div className="mt-2 flex items-end justify-between">
                    <span className="label">total</span>
                    <motion.span key={total} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="display normal-case text-[34px] text-accent tabular">
                      {rupiah(total)}
                    </motion.span>
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-white/60 p-1">
                    {METHODS.map((m) => (
                      <button key={m} onClick={() => setMethod(m)} className="relative h-8 rounded-lg text-[11px] font-semibold">
                        {method === m && <motion.span layoutId="pay-method" className="absolute inset-0 rounded-lg bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                        <span className={`relative transition-colors ${method === m ? 'text-white' : ''}`}>{METHOD_LABEL[m]}</span>
                      </button>
                    ))}
                  </div>

                  <AnimatePresence initial={false}>
                    {method === 'tunai' && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="pt-3">
                          <div className="flex gap-2">
                            <input value={fmtInput(paidRaw)} onChange={(e) => setPaidRaw(e.target.value)} inputMode="numeric" placeholder="Uang diterima" className="input text-[15px] font-semibold tabular" />
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {quick.map((v, i) => (
                              <button key={v} onClick={() => setPaidRaw(String(v))} className={`btn btn-sm ${paid === v ? 'btn-ink' : 'btn-ghost'}`}>
                                {i === 0 ? 'uang pas' : rupiah(v)}
                              </button>
                            ))}
                          </div>
                          <div className="mt-2 flex justify-between text-[12px]">
                            <span className="text-muted">Kembalian</span>
                            <span className={`font-semibold tabular ${paid && change < 0 ? 'text-accent' : ''}`}>
                              {paid ? (change < 0 ? `kurang ${rupiah(-change)}` : rupiah(change)) : '—'}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button onClick={checkout} disabled={!canPay} className="btn btn-accent btn-lg mt-4 w-full justify-between">
                    <span>{busy ? 'memproses…' : 'bayar sekarang'}</span>
                    <span className="tabular">{rupiah(total)}</span>
                  </button>
                </footer>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <ScanModal />

      <Modal open={!!sale} onClose={() => setSale(null)} title="Transaksi berhasil" width={440}>
        {sale && (
          <div>
            <Receipt sale={sale} settings={settings} />
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button onClick={(e) => printReceipt(e.currentTarget.closest('[role="dialog"]')?.querySelector<HTMLElement>('.print-area'))} className="btn btn-line btn-lg">cetak struk</button>
              <button onClick={() => { setSale(null); cart.setOpen(false); }} className="btn btn-accent btn-lg">transaksi baru</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export function ScanIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
    </svg>
  );
}
