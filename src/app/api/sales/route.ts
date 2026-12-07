import { NextResponse } from 'next/server';
import { z } from 'zod';
import { one } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { can } from '@/lib/roles';
import { getSale, listSales } from '@/lib/queries';
import { rupiah } from '@/lib/format';

const checkoutSchema = z.object({
  items: z.array(z.object({ product_id: z.number().int().positive(), qty: z.number().int().positive().max(999) })).min(1, 'Keranjang masih kosong'),
  discount: z.number().int().min(0).default(0),
  payment_method: z.enum(['tunai', 'qris', 'debit', 'transfer']),
  paid: z.number().int().min(0).default(0),
  customer_name: z.string().trim().max(80).default(''),
  note: z.string().trim().max(200).default(''),
});

export const POST = api(async (req: Request) => {
  const me = await requireUser('pos');
  const r = checkoutSchema.safeParse(await readJson(req));
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? 'Data transaksi tidak valid');
  const d = r.data;
  if (d.note === '__demo__') throw new HttpError(400, 'Catatan tidak valid');

  const row = await one<{ id: number }>(
    'select create_sale($1, $2::jsonb, $3, $4, $5, $6, $7) as id',
    [me.uid, JSON.stringify(d.items), d.discount, d.payment_method, d.paid, d.customer_name, d.note],
  );
  const sale = await getSale(row!.id);
  await logActivity(me.uid, 'transaksi', `${sale!.invoice_no} · ${rupiah(sale!.total)}`);
  return NextResponse.json({ sale }, { status: 201 });
});

export const GET = api(async (req: Request) => {
  const me = await requireUser('pos');
  const sp = new URL(req.url).searchParams;
  const all = can(me.role, 'viewAllSales');
  const result = await listSales({
    from: sp.get('from') || undefined,
    to: sp.get('to') || undefined,
    cashierId: all ? Number(sp.get('cashier')) || undefined : me.uid,
    status: (sp.get('status') as 'selesai' | 'void') || undefined,
    method: sp.get('method') || undefined,
    search: sp.get('q') || undefined,
    limit: Number(sp.get('limit')) || 50,
    offset: Number(sp.get('offset')) || 0,
  });
  return NextResponse.json(result);
});
