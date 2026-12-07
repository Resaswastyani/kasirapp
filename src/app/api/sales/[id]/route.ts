import { NextResponse } from 'next/server';
import { api, HttpError, requireUser } from '@/lib/auth';
import { can } from '@/lib/roles';
import { getSale } from '@/lib/queries';

type Ctx = { params: Promise<{ id: string }> };

export const GET = api(async (_req: Request, ctx: Ctx) => {
  const me = await requireUser('pos');
  const sale = await getSale(Number((await ctx.params).id));
  if (!sale || (!can(me.role, 'viewAllSales') && sale.cashier_id !== me.uid)) {
    throw new HttpError(404, 'Transaksi tidak ditemukan');
  }
  return NextResponse.json({ sale });
});
