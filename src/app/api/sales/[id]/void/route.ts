import { NextResponse } from 'next/server';
import { q } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { getSale } from '@/lib/queries';

type Ctx = { params: Promise<{ id: string }> };

export const POST = api(async (req: Request, ctx: Ctx) => {
  const me = await requireUser('voidSale');
  const id = Number((await ctx.params).id);
  const { reason } = await readJson<{ reason?: string }>(req);
  const why = String(reason ?? '').trim();
  if (why.length < 3) throw new HttpError(400, 'Tuliskan alasan pembatalan');

  await q('select void_sale($1, $2, $3)', [id, me.uid, why]);
  const sale = await getSale(id);
  await logActivity(me.uid, 'transaksi_void', `${sale?.invoice_no} · ${why}`);
  return NextResponse.json({ sale });
});
