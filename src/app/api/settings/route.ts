import { NextResponse } from 'next/server';
import { z } from 'zod';
import { q } from '@/lib/db';
import { api, HttpError, logActivity, readJson, requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/queries';

const schema = z.object({
  store_name: z.string().trim().min(1, 'Nama toko wajib diisi').max(80),
  address: z.string().trim().max(200).default(''),
  phone: z.string().trim().max(40).default(''),
  tax_rate: z.coerce.number().min(0, 'Pajak tidak boleh negatif').max(100, 'Pajak maksimal 100%'),
  receipt_footer: z.string().trim().max(200).default(''),
});

export const GET = api(async () => {
  await requireUser();
  return NextResponse.json({ settings: await getSettings() });
});

export const PUT = api(async (req: Request) => {
  const me = await requireUser('settings');
  const r = schema.safeParse(await readJson(req));
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? 'Data tidak valid');
  const s = r.data;
  await q(
    `update store_settings set store_name = $1, address = $2, phone = $3, tax_rate = $4, receipt_footer = $5, updated_at = now() where id = 1`,
    [s.store_name, s.address, s.phone, s.tax_rate, s.receipt_footer],
  );
  await logActivity(me.uid, 'pengaturan_ubah', `Pajak ${s.tax_rate}% · ${s.store_name}`);
  return NextResponse.json({ settings: await getSettings() });
});
