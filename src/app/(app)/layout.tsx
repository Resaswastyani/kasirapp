import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/queries';
import { AppProviders } from '@/components/providers';
import { NavPill } from '@/components/NavPill';
import { CartDrawer } from '@/components/CartDrawer';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  // Token masih ada tapi akun tidak valid lagi -> hapus cookie dulu agar tidak berputar-putar.
  if (!user) redirect('/api/auth/logout');
  const settings = await getSettings();

  return (
    <AppProviders user={user} settings={settings}>
      <NavPill />
      {children}
      <CartDrawer />
    </AppProviders>
  );
}
