import type { Metadata, Viewport } from 'next';
import { Inter_Tight } from 'next/font/google';
import './globals.css';

const interTight = Inter_Tight({
  variable: '--font-inter-tight',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'KASIRA — Aplikasi Kasir', template: '%s · KASIRA' },
  description: 'Aplikasi kasir modern untuk toko: penjualan, stok, laporan, dan manajemen pengguna.',
  icons: { icon: '/brand/mark.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#d7d7d6',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={interTight.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
