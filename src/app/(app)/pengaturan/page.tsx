import { getSettings } from '@/lib/queries';
import { Page, PageHeader } from '@/components/ui/Page';
import { SettingsView } from '@/components/settings/SettingsView';

export const metadata = { title: 'Pengaturan' };

export default async function PengaturanPage() {
  const settings = await getSettings();
  return (
    <Page>
      <PageHeader eyebrow="Toko & struk" lines={['Pengaturan']} accent={settings.store_name} />
      <SettingsView initial={settings} />
    </Page>
  );
}
