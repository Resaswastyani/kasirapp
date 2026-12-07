import { z } from 'zod';
import { HttpError } from '@/lib/auth';

const int = (min = 0) => z.coerce.number().int().min(min);

export const productSchema = z.object({
  // kosong = dibuat otomatis (lihat src/lib/sku.ts); huruf besar agar cocok dengan hasil pindai
  sku: z.string().trim().toUpperCase().max(40).default(''),
  name: z.string().trim().min(1, 'Nama produk wajib diisi').max(120),
  edition: z.string().trim().max(40).default('Koleksi'),
  brand: z.string().trim().max(60).default(''),
  category_id: z.coerce.number().int().positive().nullable().default(null),
  price: int(0),
  cost: int(0).default(0),
  stock: int(0).default(0),
  size: z.string().trim().max(40).default(''),
  material: z.string().trim().max(60).default(''),
  color: z.string().trim().max(60).default(''),
  condition: z.string().trim().max(40).default('Baru'),
  description: z.string().trim().max(1000).default(''),
  // URL gambar atau data URL hasil unggah (dikompres di browser, maks ~700 KB)
  image: z.string().max(700_000, 'Ukuran gambar terlalu besar').default(''),
  is_active: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productSchema>;

export function parseProduct(data: unknown, partial = false): ProductInput {
  const schema = partial ? productSchema.partial() : productSchema;
  const r = schema.safeParse(data);
  if (!r.success) throw new HttpError(400, r.error.issues[0]?.message ?? 'Data produk tidak valid');
  return r.data as ProductInput;
}
