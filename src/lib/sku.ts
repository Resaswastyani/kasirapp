import 'server-only';
import { one, q } from './db';

/* SKU otomatis: PREFIX-NNN.
   - PREFIX diambil dari SKU produk lain di kategori yang sama (mis. Atasan -> ATS),
     atau dibuat dari nama kategori bila kategorinya masih kosong (mis. Topi -> TPO).
   - NNN = nomor terbesar yang pernah dipakai untuk prefix itu + 1 (termasuk produk arsip). */

const SKU_RE = /^([A-Z]{2,5})-(\d+)$/;

function prefixFromName(name: string) {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '');
  if (!letters) return 'PRD';
  const consonants = letters.slice(1).replace(/[AEIOU]/g, '');
  let p = letters[0] + consonants;
  if (p.length < 3) p += letters.slice(1).replace(new RegExp(`[${p}]`, 'g'), '');
  return (p + 'XXX').slice(0, 3);
}

export async function nextSku(categoryId: number | null): Promise<string> {
  let prefix = 'PRD';
  if (categoryId) {
    const cat = await one<{ name: string }>('select name from categories where id = $1', [categoryId]);
    const rows = await q<{ sku: string }>('select sku from products where category_id = $1', [categoryId]);
    const counts = new Map<string, number>();
    for (const r of rows) {
      const m = SKU_RE.exec(r.sku.toUpperCase());
      if (m) counts.set(m[1]!, (counts.get(m[1]!) ?? 0) + 1);
    }
    const best = [...counts].sort((a, b) => b[1] - a[1])[0];
    prefix = best ? best[0] : prefixFromName(cat?.name ?? '');
  }
  const row = await one<{ n: number | null }>(
    `select max((regexp_match(upper(sku), '^' || $1 || '-([0-9]+)$'))[1]::int) as n from products`,
    [prefix],
  );
  return `${prefix}-${String((row?.n ?? 0) + 1).padStart(3, '0')}`;
}
