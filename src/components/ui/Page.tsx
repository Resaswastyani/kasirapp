import Link from 'next/link';
import { RevealTitle } from './Modal';
import { Logo } from '../Logo';

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[1440px] px-4 pb-24 pt-20 sm:px-8 sm:pt-24 lg:px-12">
      <Link href="/" className="absolute left-4 top-4 w-[92px] transition-opacity hover:opacity-70 sm:left-8 sm:top-6 lg:left-12" aria-label="Ke layar kasir">
        <Logo tagline={false} />
      </Link>
      {children}
    </main>
  );
}

export function PageHeader({
  eyebrow,
  lines,
  accent,
  right,
}: {
  eyebrow: string;
  lines: string[];
  accent?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="label fade-up mb-3 text-muted">{eyebrow}</p>
        <RevealTitle lines={lines} accent={accent} className="text-[clamp(38px,10vw,56px)] sm:text-[64px] lg:text-[84px]" />
      </div>
      {right && <div className="fade-up" style={{ animationDelay: '.25s' }}>{right}</div>}
    </header>
  );
}

export function Section({
  title,
  action,
  children,
  className = '',
  delay = 0,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <section className={`card fade-up p-4 sm:p-5 ${className}`} style={{ animationDelay: `${delay}s` }}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="label text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
