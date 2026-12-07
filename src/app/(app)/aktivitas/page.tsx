import { listLogs } from '@/lib/queries';
import { ROLE_LABEL, type Role } from '@/lib/roles';
import { dateOnly, timeOnly } from '@/lib/format';
import { Page, PageHeader } from '@/components/ui/Page';

export const metadata = { title: 'Aktivitas' };

const ACTION_LABEL: Record<string, string> = {
  login: 'Masuk',
  logout: 'Keluar',
  transaksi: 'Transaksi',
  transaksi_void: 'Void transaksi',
  produk_tambah: 'Tambah produk',
  produk_ubah: 'Ubah produk',
  produk_arsip: 'Arsip produk',
  produk_hapus: 'Hapus produk',
  stok_ubah: 'Ubah stok',
  kategori_tambah: 'Tambah kategori',
  pengguna_tambah: 'Tambah pengguna',
  pengguna_ubah: 'Ubah pengguna',
  pengguna_nonaktif: 'Nonaktifkan pengguna',
  pengguna_hapus: 'Hapus pengguna',
  pengaturan_ubah: 'Ubah pengaturan',
  ganti_password: 'Ganti password',
};

export default async function AktivitasPage() {
  const logs = await listLogs(300);
  let lastDay = '';
  return (
    <Page>
      <PageHeader eyebrow="Audit" lines={['Log', 'Aktivitas']} accent={`${logs.length} catatan terakhir`} />
      <div className="card fade-up overflow-hidden" style={{ animationDelay: '.15s' }}>
        {logs.length === 0 && <p className="py-14 text-center text-[12px] text-muted">Belum ada aktivitas.</p>}
        <ul>
          {logs.map((l) => {
            const day = dateOnly(l.created_at);
            const header = day !== lastDay;
            lastDay = day;
            const hot = l.action === 'transaksi_void' || l.action.includes('hapus') || l.action.includes('nonaktif');
            return (
              <li key={l.id}>
                {header && <p className="label sticky top-0 bg-[#ececea] px-4 py-2 text-muted sm:px-5">{day}</p>}
                <div className="flex items-start gap-3 border-t hairline px-4 py-3 text-[12px] sm:px-5">
                  <span className="w-11 shrink-0 text-muted tabular">{timeOnly(l.created_at)}</span>
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${hot ? 'bg-accent' : l.action === 'transaksi' ? 'bg-good' : 'bg-black/25'}`} />
                  <div className="min-w-0 flex-1">
                    <p>
                      <span className="font-semibold">{l.user_name ?? 'Pengguna terhapus'}</span>{' '}
                      <span className="text-muted">{l.role ? `· ${ROLE_LABEL[l.role as Role]}` : ''}</span>
                    </p>
                    <p className="text-ink-2">
                      <span className="font-medium">{ACTION_LABEL[l.action] ?? l.action}</span>
                      {l.detail && <span className="text-muted"> — {l.detail}</span>}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
