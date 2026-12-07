import { getUser } from '@/lib/auth';
import { listUsers } from '@/lib/queries';
import { manageableRoles } from '@/lib/roles';
import { Page, PageHeader } from '@/components/ui/Page';
import { UsersView } from '@/components/users/UsersView';

export const metadata = { title: 'Pengguna' };

export default async function PenggunaPage() {
  const me = (await getUser())!;
  const users = await listUsers();
  const kasir = users.filter((u) => u.role === 'kasir' && u.is_active).length;
  return (
    <Page>
      <PageHeader eyebrow="Tim & hak akses" lines={['Pengguna']} accent={`${kasir} kasir aktif`} />
      <UsersView users={users} meId={me.uid} manageable={manageableRoles(me.role)} />
    </Page>
  );
}
