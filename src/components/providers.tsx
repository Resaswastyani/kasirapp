'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Session } from '@/lib/session';
import type { CartLine, Product, StoreSettings } from '@/lib/types';

/* ------------------------------ Session ------------------------------ */
type AppCtx = { user: Session; settings: StoreSettings; setSettings: (s: StoreSettings) => void };
const AppContext = createContext<AppCtx | null>(null);
export function useApp() {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp di luar AppProviders');
  return c;
}

/* ------------------------------- Toast ------------------------------- */
type Toast = { id: number; text: string; tone: 'ok' | 'err' | 'info' };
const ToastContext = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/* -------------------------------- Cart ------------------------------- */
type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  /** panel scan barcode/QR + ketik SKU */
  scanOpen: boolean;
  setScanOpen: (v: boolean) => void;
  add: (p: Product, qty?: number, from?: DOMRect | null) => boolean;
  setQty: (id: number, qty: number) => void;
  remove: (id: number) => void;
  clear: () => void;
  bump: number;
};
const CartContext = createContext<CartCtx | null>(null);
export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error('useCart di luar AppProviders');
  return c;
}

type Flyer = { id: number; img: string; from: DOMRect; to: DOMRect };

export function AppProviders({
  user,
  settings: initialSettings,
  children,
}: {
  user: Session;
  settings: StoreSettings;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState(initialSettings);

  /* toast */
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);
  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = ++tid.current;
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  /* cart */
  const storageKey = `kasira_cart_${user.uid}`;
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      // keranjang lama bisa masih menyimpan jalur ilustrasi .svg yang sudah diganti .webp
      if (raw) setLines(JSON.parse(raw.replace(/("\/products\/[a-z-]+)\.svg"/g, '$1.webp"')));
    } catch {}
    loaded.current = true;
  }, [storageKey]);

  useEffect(() => {
    if (loaded.current) localStorage.setItem(storageKey, JSON.stringify(lines));
  }, [lines, storageKey]);

  const add = useCallback(
    (p: Product, qty = 1, from?: DOMRect | null) => {
      const inCart = lines.find((l) => l.product.id === p.id)?.qty ?? 0;
      if (inCart + qty > p.stock) {
        toast(p.stock <= 0 ? `${p.name} sedang habis` : `Stok ${p.name} tinggal ${p.stock}`, 'err');
        return false;
      }
      setLines((ls) => {
        const i = ls.findIndex((l) => l.product.id === p.id);
        if (i === -1) return [...ls, { product: p, qty }];
        const next = [...ls];
        next[i] = { product: p, qty: next[i]!.qty + qty };
        return next;
      });
      const target = document.getElementById('nav-cart')?.getBoundingClientRect();
      if (from && target && p.image) {
        const id = Date.now() + Math.random();
        setFlyers((f) => [...f, { id, img: p.image, from, to: target }]);
        setTimeout(() => {
          setFlyers((f) => f.filter((x) => x.id !== id));
          setBump((b) => b + 1);
        }, 750);
      } else {
        setBump((b) => b + 1);
      }
      return true;
    },
    [lines, toast],
  );

  const setQty = useCallback(
    (id: number, qty: number) => {
      setLines((ls) =>
        ls.flatMap((l) => {
          if (l.product.id !== id) return [l];
          if (qty <= 0) return [];
          if (qty > l.product.stock) {
            toast(`Stok ${l.product.name} tinggal ${l.product.stock}`, 'err');
            return [{ ...l, qty: l.product.stock }];
          }
          return [{ ...l, qty }];
        }),
      );
    },
    [toast],
  );

  const remove = useCallback((id: number) => setLines((ls) => ls.filter((l) => l.product.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);

  const cart = useMemo<CartCtx>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + l.qty * l.product.price, 0),
      open,
      setOpen,
      scanOpen,
      setScanOpen,
      add,
      setQty,
      remove,
      clear,
      bump,
    }),
    [lines, open, scanOpen, add, setQty, remove, clear, bump],
  );

  return (
    <AppContext.Provider value={{ user, settings, setSettings }}>
      <ToastContext.Provider value={toast}>
        <CartContext.Provider value={cart}>
          {children}

          {/* gambar terbang ke keranjang */}
          <div className="pointer-events-none fixed inset-0 z-[90]">
            {flyers.map((f) => {
              const size = Math.min(f.from.width, f.from.height, 220);
              return (
                <motion.img
                  key={f.id}
                  src={f.img}
                  alt=""
                  className="absolute left-0 top-0 object-contain"
                  style={{ width: size, height: size }}
                  initial={{
                    x: f.from.left + f.from.width / 2 - size / 2,
                    y: f.from.top + f.from.height / 2 - size / 2,
                    scale: 1,
                    opacity: 1,
                  }}
                  animate={{
                    x: f.to.left + f.to.width / 2 - size / 2,
                    y: [f.from.top + f.from.height / 2 - size / 2, f.to.top - 160, f.to.top + f.to.height / 2 - size / 2],
                    scale: 0.08,
                    opacity: [1, 1, 0.4],
                  }}
                  transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
                />
              );
            })}
          </div>

          {/* toast */}
          <div className="pointer-events-none fixed bottom-20 left-1/2 z-[100] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col items-center gap-2 md:bottom-6 md:left-6 md:translate-x-0 md:items-start">
            <AnimatePresence>
              {toasts.map((t) => (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-ink px-3.5 py-2.5 text-[12px] font-medium text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,.5)]"
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      t.tone === 'ok' ? 'bg-[#5bd38b]' : t.tone === 'err' ? 'bg-accent-2' : 'bg-white/70'
                    }`}
                  />
                  {t.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </CartContext.Provider>
      </ToastContext.Provider>
    </AppContext.Provider>
  );
}
