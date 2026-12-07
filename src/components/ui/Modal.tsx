'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';

export function useEscape(active: boolean, fn: () => void) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && fn();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active, fn]);
}

export function Backdrop({ onClick, z = 60, strong = false }: { onClick?: () => void; z?: number; strong?: boolean }) {
  return (
    <motion.div
      className="fixed inset-0"
      style={{ zIndex: z }}
      initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      animate={{ opacity: 1, backdropFilter: strong ? 'blur(16px)' : 'blur(10px)' }}
      exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
    >
      <div className={`absolute inset-0 ${strong ? 'bg-[#9a9a98]/45' : 'bg-[#8d8d8b]/30'}`} />
    </motion.div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 520,
  tone = 'paper',
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  width?: number;
  tone?: 'paper' | 'accent';
}) {
  useEscape(open, onClose);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <Backdrop onClick={onClose} z={70} />
          <div className="pointer-events-none fixed inset-0 z-[71] flex items-end justify-center p-0 sm:items-center sm:p-6">
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.94, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className={`pointer-events-auto relative max-h-[92dvh] w-full overflow-y-auto thin-scroll rounded-t-2xl p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,.45)] sm:rounded-2xl sm:p-7 ${
                tone === 'accent' ? 'bg-accent text-ink' : 'bg-paper'
              }`}
              style={{ maxWidth: width }}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                {title ? <h2 className="display text-[26px] sm:text-[30px]">{title}</h2> : <span />}
                <button onClick={onClose} className="-mr-1 -mt-1 grid h-8 w-8 place-items-center rounded-full text-lg transition hover:bg-black/5" aria-label="Tutup">
                  ×
                </button>
              </div>
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Judul halaman dengan animasi baris naik seperti di video. */
export function RevealTitle({
  lines,
  accent,
  className = '',
  delay = 0,
}: {
  lines: string[];
  accent?: string;
  className?: string;
  delay?: number;
}) {
  const all = accent ? [...lines, accent] : lines;
  return (
    <h1 className={`display ${className}`}>
      {all.map((l, i) => (
        <span key={i} className="reveal-line">
          <span
            className={accent && i === all.length - 1 ? 'text-accent' : ''}
            style={{ animationDelay: `${delay + i * 0.09}s` }}
          >
            {l}
          </span>
        </span>
      ))}
    </h1>
  );
}

export function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="group border-b hairline" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between py-2.5 label text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-[14px] font-normal transition-transform duration-300 group-open:rotate-45">+</span>
      </summary>
      <div className="pb-3 text-[12px] leading-relaxed text-ink-2">{children}</div>
    </details>
  );
}
