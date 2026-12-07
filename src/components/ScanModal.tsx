'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Product } from '@/lib/types';
import { rupiah } from '@/lib/format';
import { Modal } from './ui/Modal';
import { useCart, useToast } from './providers';

/* Scan barang ke keranjang:
   - kamera HP/tablet/laptop membaca QR & barcode (Code 128, EAN, dll.) yang tercetak di label,
   - pemindai barcode USB/Bluetooth (mengetik SKU + Enter) ke kolom input,
   - atau ketik manual SKU / nama barang dengan saran pencarian. */

type CamState = 'idle' | 'starting' | 'on' | 'denied' | 'none' | 'error';
type Recent = { key: number; product: Product };

const CAM_KEY = 'kasira_scan_cam';
const CAM_MSG: Record<Exclude<CamState, 'on' | 'idle'>, string> = {
  starting: 'Menyalakan kamera…',
  denied: 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau ketik SKU di bawah.',
  none: 'Kamera tidak ditemukan di perangkat ini. Gunakan pemindai barcode atau ketik SKU di bawah.',
  error: 'Kamera tidak bisa dibuka. Coba lagi, atau ketik SKU di bawah.',
};

function beep(ok: boolean) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = ok ? 1250 : 320;
    o.type = ok ? 'sine' : 'square';
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (ok ? 0.12 : 0.25));
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.3);
    setTimeout(() => ctx.close(), 400);
  } catch {
    /* tanpa suara */
  }
  navigator.vibrate?.(ok ? 40 : [70, 50, 70]);
}

export function ScanModal() {
  const cart = useCart();
  const toast = useToast();
  const open = cart.scanOpen;
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [camOn, setCamOn] = useState(false);
  const [cam, setCam] = useState<CamState>('idle');
  const [flash, setFlash] = useState<{ ok: boolean; k: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const close = () => cart.setScanOpen(false);

  // data stok terbaru setiap kali dibuka
  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch('/api/products')
      .then((r) => r.json())
      .then((d: { products?: Product[] }) => alive && setProducts(d.products ?? []))
      .catch(() => alive && toast('Gagal memuat daftar barang', 'err'));
    return () => {
      alive = false;
    };
  }, [open, toast]);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setRecent([]);
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const pref = localStorage.getItem(CAM_KEY);
    setCamOn(pref ? pref === '1' : coarse);
    // di layar sentuh keyboard tidak langsung muncul agar kamera tidak tertutup
    if (!coarse) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  const toggleCam = (v: boolean) => {
    setCamOn(v);
    localStorage.setItem(CAM_KEY, v ? '1' : '0');
  };

  const bySku = useMemo(() => new Map(products.map((p) => [p.sku.toUpperCase(), p])), [products]);

  const sugg = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return products
      .map((p) => {
        const sku = p.sku.toLowerCase();
        const name = p.name.toLowerCase();
        const score =
          sku === s ? 100
          : sku.startsWith(s) ? 80
          : name.startsWith(s) ? 60
          : `${name} ${p.brand} ${sku} ${p.color} ${p.category ?? ''}`.toLowerCase().includes(s) ? 40
          : -1;
        return { p, score };
      })
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name, 'id'))
      .slice(0, 6)
      .map((x) => x.p);
  }, [q, products]);

  function addProduct(p: Product) {
    const ok = cart.add(p, 1);
    beep(ok);
    setFlash({ ok, k: Date.now() });
    if (ok) {
      setRecent((r) => [{ key: Date.now() + Math.random(), product: p }, ...r.filter((x) => x.product.id !== p.id)].slice(0, 5));
      toast(`${p.name} masuk keranjang`, 'ok');
    }
    return ok;
  }

  function addCode(raw: string) {
    const code = raw.trim().toUpperCase();
    if (!code) return false;
    const p = bySku.get(code);
    if (!p) {
      beep(false);
      setFlash({ ok: false, k: Date.now() });
      toast(`Kode ${code} tidak terdaftar`, 'err');
      return false;
    }
    return addProduct(p);
  }

  // kamera memanggil fungsi terbaru lewat ref (callback-nya hanya didaftarkan sekali)
  const addCodeRef = useRef(addCode);
  addCodeRef.current = addCode;

  /* -------------------------------- kamera -------------------------------- */
  useEffect(() => {
    if (!open || !camOn) {
      setCam('idle');
      return;
    }
    let controls: { stop: () => void } | null = null;
    let cancelled = false;
    const last = { code: '', t: 0 };
    // @zxing/library 0.23 menulis console.warn untuk setiap frame tanpa kode (bug pustaka:
    // NotFoundException bukan turunan ReaderException). Disenyapkan selama kamera menyala.
    const warn = console.warn;
    const quiet = (...a: unknown[]) => {
      if (typeof a[0] === 'string' && a[0].startsWith('MultiFormatReader: non-ReaderException')) return;
      warn(...a);
    };
    console.warn = quiet;
    setCam('starting');
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setCam('none');
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ]);
        if (cancelled || !videoRef.current) return;
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39,
          BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A,
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120, delayBetweenScanSuccess: 250 });
        const c = await reader.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } },
          videoRef.current,
          (res) => {
            if (!res) return;
            const code = res.getText();
            const now = Date.now();
            // kode yang sama dianggap scan baru setelah keluar dari kamera ±2 detik
            if (code === last.code && now - last.t < 2000) {
              last.t = now;
              return;
            }
            last.code = code;
            last.t = now;
            addCodeRef.current(code);
          },
        );
        if (cancelled) return c.stop();
        controls = c;
        setCam('on');
      } catch (e) {
        if (cancelled) return;
        const name = (e as { name?: string }).name;
        setCam(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : 'error');
      }
    })();
    return () => {
      cancelled = true;
      controls?.stop();
      if (console.warn === quiet) console.warn = warn;
    };
  }, [open, camOn]);

  // pemindai USB mengetik saat kolom tidak fokus -> arahkan ke kolom input
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open]);

  function submit() {
    const s = q.trim();
    if (!s) return;
    if (bySku.has(s.toUpperCase())) addCode(s);
    else if (sugg[hi]) addProduct(sugg[hi]);
    else addCode(s);
    setQ('');
    setHi(0);
  }

  const qtyOf = (id: number) => cart.lines.find((l) => l.product.id === id)?.qty ?? 0;

  return (
    <Modal open={open} onClose={close} title="Scan barang" width={560}>
      <div className="flex flex-col gap-4">
        {camOn ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink sm:aspect-[16/10]">
            <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
            {/* bingkai bidik + garis pindai */}
            <div className="pointer-events-none absolute inset-[13%_16%]">
              {['left-0 top-0 border-l-[3px] border-t-[3px] rounded-tl-xl', 'right-0 top-0 border-r-[3px] border-t-[3px] rounded-tr-xl', 'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-xl', 'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-xl'].map((c) => (
                <span key={c} className={`absolute h-7 w-7 border-white/90 ${c}`} />
              ))}
              {cam === 'on' && <span className="scan-line absolute inset-x-3 h-[2px] rounded-full bg-accent shadow-[0_0_14px_2px_rgba(232,71,28,.7)]" />}
            </div>
            <AnimatePresence>
              {flash && (
                <motion.div
                  key={flash.k}
                  className={`pointer-events-none absolute inset-0 rounded-2xl ring-[6px] ring-inset ${flash.ok ? 'ring-[#5bd38b]' : 'ring-accent'}`}
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  onAnimationComplete={() => setFlash(null)}
                />
              )}
            </AnimatePresence>
            {cam !== 'on' && cam !== 'idle' && (
              <p className="absolute inset-0 grid place-items-center px-8 text-center text-[12px] leading-relaxed text-white/80">{CAM_MSG[cam]}</p>
            )}
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
              <span className="rounded-lg bg-black/45 px-2.5 py-1 text-[10px] text-white/85 backdrop-blur">
                {cam === 'on' ? 'Arahkan barcode atau QR ke dalam bingkai' : 'kamera'}
              </span>
              <button onClick={() => toggleCam(false)} className="rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-white">
                matikan kamera
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => toggleCam(true)}
            className="group flex items-center gap-4 rounded-2xl border border-dashed border-black/20 bg-white/50 p-4 text-left transition hover:border-accent hover:bg-white"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-white transition group-hover:bg-accent">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10" />
              </svg>
            </span>
            <span>
              <span className="block text-[13px] font-semibold">Nyalakan kamera untuk scan</span>
              <span className="block text-[11px] text-muted">Baca QR atau barcode dari label barang. Pemindai barcode USB bisa langsung dipakai tanpa kamera.</span>
            </span>
          </button>
        )}

        <div>
          <label htmlFor="scan-input" className="label mb-2 block text-muted">ketik atau scan SKU / nama barang</label>
          <div className="relative">
            <input
              id="scan-input"
              ref={inputRef}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setHi(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submit();
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setHi((h) => Math.min(h + 1, Math.max(0, sugg.length - 1)));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setHi((h) => Math.max(0, h - 1));
                }
              }}
              autoComplete="off"
              placeholder="mis. ATS-001 atau kaos"
              className="input h-12 pr-24 font-mono text-[14px] uppercase placeholder:font-sans placeholder:normal-case"
            />
            <button onClick={submit} disabled={!q.trim()} className="btn btn-accent absolute right-1.5 top-1.5 h-9 rounded-lg px-4 text-[11px]">
              tambah
            </button>
          </div>
          {sugg.length > 0 && (
            <ul className="mt-2 overflow-hidden rounded-xl bg-white/70" role="listbox" aria-label="Saran barang">
              {sugg.map((p, i) => (
                <li key={p.id} role="option" aria-selected={i === hi}>
                  <button
                    onMouseEnter={() => setHi(i)}
                    onClick={() => {
                      addProduct(p);
                      setQ('');
                      setHi(0);
                      inputRef.current?.focus();
                    }}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left transition ${i === hi ? 'bg-accent/10' : ''}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image || '/brand/mark.svg'} alt="" className="h-9 w-9 shrink-0 rounded-lg bg-canvas object-contain p-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-semibold">{p.name}</span>
                      <span className="block font-mono text-[10px] text-muted">{p.sku} · stok {p.stock}</span>
                    </span>
                    <span className="text-[12px] font-semibold tabular">{rupiah(p.price)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {q.trim() && sugg.length === 0 && products.length > 0 && (
            <p className="mt-2 text-[11px] text-muted">Tidak ada barang yang cocok dengan “{q.trim()}”.</p>
          )}
        </div>

        {recent.length > 0 && (
          <div>
            <p className="label mb-2 text-muted">baru masuk keranjang</p>
            <ul className="divide-y divide-line rounded-xl bg-white/50 px-3">
              <AnimatePresence initial={false}>
                {recent.map((r) => (
                  <motion.li
                    key={r.key}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-3 overflow-hidden py-2 text-[12px]"
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#5bd38b] text-[10px] text-white">✓</span>
                    <span className="min-w-0 flex-1 truncate">{r.product.name}</span>
                    <span className="font-mono text-[10px] text-muted">{r.product.sku}</span>
                    <span className="w-14 text-right text-[11px] font-semibold tabular">{qtyOf(r.product.id)} pcs</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-[11px] text-muted tabular">
            {cart.count} barang · {rupiah(cart.subtotal)}
          </span>
          <button onClick={close} className="btn btn-line btn-lg">selesai</button>
          <button
            onClick={() => {
              close();
              cart.setOpen(true);
            }}
            className="btn btn-accent btn-lg"
          >
            lihat keranjang
          </button>
        </div>
      </div>
    </Modal>
  );
}
