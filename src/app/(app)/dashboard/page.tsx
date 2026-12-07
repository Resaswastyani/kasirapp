import Link from 'next/link';
import { getDashboard } from '@/lib/queries';
import { Page, PageHeader, Section } from '@/components/ui/Page';
import { BarChart, BarList, Delta } from '@/components/dashboard/Charts';
import { dateOnly, METHOD_LABEL, num, rupiah, rupiahShort, timeOnly } from '@/lib/format';

export const metadata = { title: 'Dashboard' };

const RANGES = [
  { v: 1, label: 'Hari ini', accent: 'Hari ini' },
  { v: 7, label: '7 hari', accent: '7 hari terakhir' },
  { v: 30, label: '30 hari', accent: '30 hari terakhir' },
];

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const days = RANGES.find((r) => String(r.v) === sp.range)?.v ?? 7;
  const d = await getDashboard(days);
  const range = RANGES.find((r) => r.v === days)!;

  const dayFmt = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' });
  const daily = d.daily.map((x) => ({
    key: x.day,
    label: dayFmt.format(new Date(x.day + 'T00:00:00Z')),
    sub: days > 7 ? dayFmt.format(new Date(x.day + 'T00:00:00Z')).split(' ')[0] : dayFmt.format(new Date(x.day + 'T00:00:00Z')),
    value: x.revenue,
    tip: `${rupiah(x.revenue)} · ${x.orders} transaksi`,
  }));
  const hours = Array.from({ length: 13 }, (_, i) => i + 9).map((h) => {
    const o = d.byHour.find((x) => x.hour === h)?.orders ?? 0;
    return { key: String(h), label: `${String(h).padStart(2, '0')}.00`, sub: String(h).padStart(2, '0'), value: o, tip: `${o} transaksi` };
  });

  const kpis = [
    { label: 'Pendapatan', value: rupiah(d.kpi.revenue), cur: d.kpi.revenue, prev: d.prev.revenue, big: true },
    { label: 'Transaksi', value: num(d.kpi.orders), cur: d.kpi.orders, prev: d.prev.orders },
    { label: 'Barang terjual', value: num(d.kpi.items), cur: d.kpi.items, prev: d.prev.items },
    { label: 'Laba kotor', value: rupiah(d.kpi.profit), cur: d.kpi.profit, prev: d.prev.profit, big: true },
  ];

  return (
    <Page>
      <PageHeader
        eyebrow="Dashboard"
        lines={['Ringkasan', 'Penjualan']}
        accent={range.accent}
        right={
          <div className="pill grid grid-cols-3 gap-1 p-1 sm:flex">
            {RANGES.map((r) => (
              <Link
                key={r.v}
                href={`/dashboard?range=${r.v}`}
                aria-current={r.v === days ? 'page' : undefined}
                className={`rounded-lg px-3 py-2.5 text-center text-[12px] font-semibold transition sm:py-1.5 sm:text-[11px] ${r.v === days ? 'bg-ink text-white' : 'hover:bg-black/5'}`}
              >
                {r.label}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <div
            key={k.label}
            className={`card fade-up flex flex-col justify-between gap-4 p-4 sm:gap-6 sm:p-5 ${k.big ? 'col-span-2 sm:col-span-1' : ''}`}
            style={{ animationDelay: `${0.1 + i * 0.06}s` }}
          >
            <p className="label text-muted">{k.label}</p>
            <div>
              <p className={`display normal-case whitespace-nowrap tabular lg:text-[clamp(22px,2.5vw,40px)] ${k.big ? 'text-[clamp(30px,9vw,36px)] sm:text-[clamp(20px,4.4vw,30px)]' : 'text-[28px] sm:text-[clamp(20px,4.4vw,30px)]'}`}>{k.value}</p>
              <div className="mt-2"><Delta cur={k.cur} prev={k.prev} /></div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <Section title={`Pendapatan harian · ${range.accent.toLowerCase()}`} className="lg:col-span-8" delay={0.3}>
          {days === 1 ? (
            <div className="flex h-[220px] flex-col items-start justify-end">
              <p className="label text-muted">rata-rata per transaksi</p>
              <p className="display normal-case mt-1 text-[clamp(34px,10vw,48px)] text-accent tabular">{rupiah(d.kpi.avg)}</p>
              <p className="mt-2 text-[12px] text-muted">Pilih 7 atau 30 hari untuk melihat tren harian.</p>
            </div>
          ) : (
            <BarChart data={daily} caption="Pendapatan harian" labelEvery={days > 7 ? 5 : 1} />
          )}
        </Section>

        <Section title="Metode pembayaran" className="lg:col-span-4" delay={0.36}>
          <BarList
            rows={d.byMethod.map((m) => ({
              key: m.method,
              label: METHOD_LABEL[m.method] ?? m.method,
              value: m.revenue,
              display: rupiahShort(m.revenue),
              sub: `${m.orders}×`,
            }))}
          />
          <div className="mt-5 border-t hairline pt-4">
            <p className="label text-muted">rata-rata transaksi</p>
            <p className="display normal-case mt-1 text-[28px] tabular">{rupiah(d.kpi.avg)}</p>
          </div>
        </Section>

        <Section title="Produk terlaris" className="lg:col-span-5" delay={0.42}>
          {d.topProducts.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">Belum ada penjualan</p>
          ) : (
            <ul className="divide-y divide-line">
              {d.topProducts.map((p, i) => (
                <li key={p.id} className="fade-up flex items-center gap-3 py-2.5" style={{ animationDelay: `${0.45 + i * 0.05}s` }}>
                  <span className="w-4 text-[11px] text-muted tabular">{i + 1}</span>
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-canvas">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt="" className="h-9 w-9 object-contain" />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{p.name}</span>
                  <span className="text-right text-[12px] tabular">
                    {p.qty} pcs
                    <span className="block text-[10px] text-muted">{rupiahShort(p.revenue)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Kinerja kasir" className="lg:col-span-4" delay={0.48}>
          <BarList
            rows={d.byCashier.map((c) => ({
              key: c.id,
              label: c.name,
              value: c.revenue,
              display: rupiahShort(c.revenue),
              sub: `${c.orders} trx`,
            }))}
          />
        </Section>

        <Section
          title="Stok menipis"
          className="lg:col-span-3"
          delay={0.54}
          action={<Link href="/produk?stok=menipis" className="-my-2 py-2 text-[12px] font-semibold text-accent sm:text-[11px]">kelola →</Link>}
        >
          {d.lowStock.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-muted">Semua stok aman 👌</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {d.lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-2.5 text-[12px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt="" className="h-8 w-8 rounded-md bg-canvas object-contain p-0.5" />
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className={`chip ${p.stock === 0 ? 'bg-accent text-white' : 'bg-accent/12 text-accent'}`}>
                    {p.stock === 0 ? 'habis' : `${p.stock} pcs`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Jam ramai (jumlah transaksi)" className="lg:col-span-7" delay={0.6}>
          <BarChart data={hours} height={170} format="count" caption="Transaksi per jam" />
        </Section>

        <Section
          title="Transaksi terbaru"
          className="lg:col-span-5"
          delay={0.66}
          action={<Link href="/transaksi" className="-my-2 py-2 text-[12px] font-semibold text-accent sm:text-[11px]">semua →</Link>}
        >
          <ul className="divide-y divide-line">
            {d.recent.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-[12px]">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[11px]">{s.invoice_no}</p>
                  <p className="text-[10px] text-muted">
                    {dateOnly(s.created_at)} · {timeOnly(s.created_at)} · {s.cashier_name}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-semibold tabular ${s.status === 'void' ? 'text-muted line-through' : ''}`}>{rupiah(s.total)}</p>
                  <p className="text-[10px] text-muted">{METHOD_LABEL[s.payment_method]}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </Page>
  );
}
