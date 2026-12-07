import { getUser } from '@/lib/auth';
import { can } from '@/lib/roles';
import { listSales, listUsers } from '@/lib/queries';
import { todayISO } from '@/lib/format';
import { Page, PageHeader } from '@/components/ui/Page';
import { TransactionsView } from '@/components/transactions/TransactionsView';

export const metadata = { title: 'Transaksi' };

const PER_PAGE = 30;

export default async function TransaksiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const me = (await getUser())!;
  const sp = await searchParams;
  const all = can(me.role, 'viewAllSales');
  const page = Math.max(1, Number(sp.page) || 1);

  // default: 7 hari terakhir
  const to = sp.to || todayISO();
  const from = sp.from || new Date(new Date(to).getTime() - 6 * 86400000).toISOString().slice(0, 10);

  const [result, users] = await Promise.all([
    listSales({
      from,
      to,
      cashierId: all ? Number(sp.cashier) || undefined : me.uid,
      status: sp.status === 'void' || sp.status === 'selesai' ? sp.status : undefined,
      method: sp.method || undefined,
      search: sp.q || undefined,
      limit: PER_PAGE,
      offset: (page - 1) * PER_PAGE,
    }),
    all ? listUsers() : Promise.resolve([]),
  ]);

  return (
    <Page>
      <PageHeader eyebrow="Riwayat penjualan" lines={['Transaksi']} accent={all ? 'Semua kasir' : 'Milik saya'} />
      <TransactionsView
        rows={result.rows}
        total={result.total}
        sum={result.sum}
        page={page}
        perPage={PER_PAGE}
        filters={{ from, to, cashier: sp.cashier ?? '', status: sp.status ?? '', method: sp.method ?? '', q: sp.q ?? '' }}
        cashiers={users.map((u) => ({ id: u.id, name: u.name }))}
        canSeeAll={all}
        canVoid={can(me.role, 'voidSale')}
      />
    </Page>
  );
}
