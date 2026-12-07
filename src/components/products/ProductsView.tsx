'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import type { Category, Product } from '@/lib/types';
import { rupiah, rupiahShort } from '@/lib/format';
import { Modal } from '../ui/Modal';
import { useToast } from '../providers';
import { CodeCard } from '../codes/Codes';
import { LabelModal } from '../codes/LabelModal';
import { BrandBadge } from '@/components/BrandBadge';

const ART = [
  'kaos-senja', 'kaos-malam', 'kaos-sage', 'rugby-lawang', 'hoodie-bata', 'fleece-teal', 'coach-hitam', 'bomber-zaitun',
  'kargo-marun', 'jeans-pudar', 'chino-pasir', 'trail-jamur', 'runner-abu', 'sneakers-kapur', 'chelsea-lumut',
  'wrap-samudra', 'cateye-anggur', 'kotak-jelaga', 'topi-zaitun', 'beanie-jingga', 'tote-pasar', 'selempang-malam',
  'jam-kapsul', 'kaos-kaki',
].map((a) => `/products/${a}.webp`);

const CONDITIONS = ['Baru', 'Seperti baru', 'Sangat baik', 'Baik'];
const EDITIONS = ['Rilis Baru', 'Koleksi Inti', 'Edisi Arsip'];

export function ProductsView({
  products, categories, initialStock, stockValue,
}: {
  products: Product[]; categories: Category[]; initialStock: '' | 'low'; stockValue: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [stock, setStock] = useState<'' | 'low' | 'out' | 'archived'>(initialStock);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [labels, setLabels] = useState<Product[]>([]);
  const [labelOpen, setLabelOpen] = useState(false);
  const showLabels = (ps: Product[]) => {
    setLabels(ps);
    setLabelOpen(true);
  };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (stock === 'archived' ? !p.is_active : p.is_active) &&
        (!cat || String(p.category_id) === cat) &&
        (stock !== 'low' || p.stock <= 5) &&
        (stock !== 'out' || p.stock === 0) &&
        (!s || `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(s)),
    );
  }, [products, q, cat, stock]);

  const active = products.filter((p) => p.is_active);
  const low = active.filter((p) => p.stock <= 5).length;

  async function patch(p: Product, body: Partial<Product>, msg: string) {
    setBusyId(p.id);
    const res = await fetch(`/api/products/${p.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) return toast(data.error, 'err');
    toast(msg, 'ok');
    router.refresh();
  }

  async function remove(p: Product) {
    if (!confirm(`Hapus "${p.name}"? Produk yang sudah pernah terjual akan diarsipkan.`)) return;
    setBusyId(p.id);
    const res = await fetch(`/api/products/${p.id}`, { method: 'DELETE' });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) return toast(data.error, 'err');
    toast(data.archived ? `${p.name} diarsipkan (punya riwayat penjualan)` : `${p.name} dihapus`, 'ok');
    router.refresh();
  }

  return (
    <div>
      <div className="fade-up mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4" style={{ animationDelay: '.12s' }}>
        <Stat label="Produk aktif" value={String(active.length)} />
        <Stat label="Total stok" value={`${active.reduce((s, p) => s + p.stock, 0)} pcs`} />
        <Stat label="Nilai stok (modal)" value={rupiahShort(stockValue)} />
        <Stat label="Stok menipis" value={String(low)} accent={low > 0} />
      </div>

      <div className="card fade-up mb-3 flex flex-wrap items-end gap-3 p-4" style={{ animationDelay: '.2s' }}>
        <label className="field min-w-[200px] flex-1"><span>Cari</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama, SKU, merek…" className="input h-9" />
        </label>
        <label className="field w-[160px]"><span>Kategori</span>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="input h-9">
            <option value="">Semua</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-1 pb-0.5">
          {([['', 'semua'], ['low', 'menipis'], ['out', 'habis'], ['archived', 'arsip']] as const).map(([v, l]) => (
            <button key={v} onClick={() => setStock(v)} className={`btn btn-sm ${stock === v ? 'btn-ink' : 'btn-ghost'}`}>{l}</button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <button onClick={() => showLabels(list)} disabled={!list.length} className="btn btn-line">cetak label ({list.length})</button>
          <button onClick={() => setEditing('new')} className="btn btn-accent">+ tambah produk</button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {list.length === 0 && <p className="card col-span-full py-14 text-center text-[12px] text-muted">Tidak ada produk.</p>}
        {list.map((p, i) => (
          <motion.div
            key={p.id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 18) * 0.025, type: 'spring', stiffness: 300, damping: 30 }}
            className={`card group flex gap-3 p-3 transition ${busyId === p.id ? 'opacity-50' : ''}`}
          >
            <button onClick={() => setEditing(p)} className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-canvas transition group-hover:bg-panel">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image || '/brand/mark.svg'} alt="" className="h-20 w-20 object-contain transition-transform duration-500 group-hover:scale-105" />
            </button>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold leading-tight">{p.name}</p>
                  <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
                    <BrandBadge brand={p.brand} size={14} />
                    <span className="truncate">{p.brand || '—'} · {p.category ?? '—'} · <span className="font-mono">{p.sku}</span></span>
                  </p>
                </div>
                <div className="flex shrink-0 gap-3">
                  <button onClick={() => showLabels([p])} className="text-[11px] font-semibold text-muted transition hover:text-accent">label</button>
                  <button onClick={() => setEditing(p)} className="text-[11px] font-semibold text-muted transition hover:text-accent">ubah</button>
                </div>
              </div>
              <p className="mt-1 text-[14px] font-semibold tabular">{rupiah(p.price)}</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                {p.is_active ? (
                  <div className="flex items-center rounded-lg bg-white/70">
                    <button disabled={p.stock <= 0 || busyId === p.id} onClick={() => patch(p, { stock: p.stock - 1 }, `Stok ${p.name}: ${p.stock - 1}`)} className="h-7 w-7 text-[14px] disabled:opacity-30" aria-label="Kurangi stok">−</button>
                    <span className={`min-w-10 text-center text-[11px] font-semibold tabular ${p.stock === 0 ? 'text-accent' : p.stock <= 5 ? 'text-accent/80' : ''}`}>
                      {p.stock === 0 ? 'habis' : `${p.stock} pcs`}
                    </span>
                    <button disabled={busyId === p.id} onClick={() => patch(p, { stock: p.stock + 1 }, `Stok ${p.name}: ${p.stock + 1}`)} className="h-7 w-7 text-[14px]" aria-label="Tambah stok">+</button>
                  </div>
                ) : (
                  <button onClick={() => patch(p, { is_active: true }, `${p.name} diaktifkan kembali`)} className="btn btn-sm btn-ghost">aktifkan lagi</button>
                )}
                <button onClick={() => remove(p)} className="text-[11px] text-muted transition hover:text-accent">{p.is_active ? 'hapus' : ''}</button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <ProductForm
        open={editing !== null}
        product={editing === 'new' ? null : editing}
        categories={categories}
        onClose={() => setEditing(null)}
        onSaved={(created) => {
          setEditing(null);
          router.refresh();
          if (created) showLabels([created]);
        }}
      />
      <LabelModal open={labelOpen && labels.length > 0} onClose={() => setLabelOpen(false)} products={labels} />
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="card p-4">
      <p className="label text-muted">{label}</p>
      <p className={`display normal-case mt-2 text-[26px] tabular sm:text-[30px] ${accent ? 'text-accent' : ''}`}>{value}</p>
    </div>
  );
}

/** Kompres gambar unggahan di browser -> data URL WebP ±600px. */
async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const max = 640;
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s);
    c.height = Math.round(img.height * s);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ProductForm({
  open, product, categories, onClose, onSaved,
}: {
  open: boolean; product: Product | null; categories: Category[]; onClose: () => void; onSaved: (created: Product | null) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [image, setImage] = useState('');
  const [picker, setPicker] = useState(false);
  const [sku, setSku] = useState('');
  const [skuAuto, setSkuAuto] = useState(false); // true = SKU usulan sistem, ikut berubah saat kategori diganti
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const key = product?.id ?? 'new';
  const [lastKey, setLastKey] = useState<string | number | null>(null);
  if (open && lastKey !== key) {
    setLastKey(key);
    setImage(product?.image ?? ART[0]!);
    setErr('');
    setPicker(false);
    setSku(product?.sku ?? '');
    setSkuAuto(!product);
    setCategoryId(product ? product.category_id : categories[0]?.id ?? null);
  }

  // produk baru: SKU diusulkan otomatis dari kategori, jadi barcode & QR langsung terlihat
  useEffect(() => {
    if (!open || product || !skuAuto) return;
    const ctl = new AbortController();
    fetch(`/api/products/next-sku?category=${categoryId ?? ''}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { sku?: string } | null) => d?.sku && setSku(d.sku))
      .catch(() => {});
    return () => ctl.abort();
  }, [open, product, skuAuto, categoryId]);
  if (!open && lastKey !== null) setLastKey(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      sku: sku.trim().toUpperCase(), name: f.get('name'), brand: f.get('brand'), edition: f.get('edition'),
      category_id: categoryId,
      price: Number(String(f.get('price')).replace(/\D/g, '')), cost: Number(String(f.get('cost')).replace(/\D/g, '')),
      stock: Number(f.get('stock')), size: f.get('size'), material: f.get('material'), color: f.get('color'),
      condition: f.get('condition'), description: f.get('description'), image,
    };
    setBusy(true);
    setErr('');
    const res = await fetch(product ? `/api/products/${product.id}` : '/api/products', {
      method: product ? 'PATCH' : 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(data.error);
    toast(product ? 'Produk diperbarui' : `Produk ditambahkan · SKU ${data.sku}`, 'ok');
    onSaved(
      product
        ? null
        : ({
            ...body,
            id: data.id,
            sku: data.sku,
            category: categories.find((c) => c.id === categoryId)?.name ?? null,
            is_active: true,
          } as unknown as Product),
    );
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('File harus berupa gambar', 'err');
    try {
      const data = await compressImage(file);
      if (data.length > 690_000) return toast('Gambar masih terlalu besar setelah dikompres', 'err');
      setImage(data);
    } catch {
      toast('Gagal membaca gambar', 'err');
    }
    e.target.value = '';
  }

  const p = product;
  return (
    <Modal open={open} onClose={onClose} title={p ? 'Ubah produk' : 'Produk baru'} width={760}>
      <form key={String(key)} onSubmit={submit} className="grid grid-cols-1 gap-5 md:grid-cols-[220px_1fr]">
        <div>
          <div className="grid aspect-square place-items-center rounded-2xl bg-canvas">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image || '/brand/mark.svg'} alt="" className="h-[82%] w-[82%] object-contain" />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-sm btn-ghost">unggah foto</button>
            <button type="button" onClick={() => setPicker((v) => !v)} className="btn btn-sm btn-ghost">ilustrasi</button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
          {picker && (
            <div className="mt-2 grid max-h-44 grid-cols-4 gap-1 overflow-y-auto thin-scroll rounded-xl bg-white/50 p-1.5">
              {ART.map((a) => (
                <button type="button" key={a} onClick={() => { setImage(a); setPicker(false); }} className={`grid aspect-square place-items-center rounded-lg ${image === a ? 'bg-accent/20' : 'hover:bg-black/5'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a} alt="" className="h-[80%] w-[80%] object-contain" />
                </button>
              ))}
            </div>
          )}
          <label className="field mt-3"><span>atau URL gambar</span>
            <input value={image.startsWith('data:') ? '(foto unggahan)' : image} onChange={(e) => setImage(e.target.value)} disabled={image.startsWith('data:')} className="input h-9 text-[12px]" />
          </label>
          {image.startsWith('data:') && <button type="button" onClick={() => setImage(ART[0]!)} className="mt-1 text-[11px] text-accent">hapus foto</button>}
          <p className="label mb-1.5 mt-4 text-muted">barcode & QR</p>
          <CodeCard sku={sku.trim().toUpperCase()} compact />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="field col-span-2"><span>Nama produk</span><input name="name" defaultValue={p?.name} required className="input" /></label>
          <label className="field"><span>SKU {skuAuto && <em className="font-normal not-italic text-accent">· otomatis</em>}
              {!p && !skuAuto && <button type="button" onClick={() => setSkuAuto(true)} className="font-normal text-accent">· pakai otomatis</button>}</span>
            <input
              name="sku"
              value={sku}
              onChange={(e) => {
                setSku(e.target.value.toUpperCase());
                setSkuAuto(false);
              }}
              required={!!p}
              placeholder="otomatis"
              className="input font-mono uppercase"
            />
          </label>
          <label className="field"><span>Merek</span><input name="brand" defaultValue={p?.brand} className="input" /></label>
          <label className="field"><span>Kategori</span>
            <select name="category_id" value={categoryId ?? ''} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)} className="input">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field"><span>Edisi</span>
            <select name="edition" defaultValue={p?.edition ?? 'Koleksi Inti'} className="input">
              {[...new Set([...EDITIONS, p?.edition].filter(Boolean))].map((e) => <option key={e}>{e}</option>)}
            </select>
          </label>
          <label className="field"><span>Harga jual (Rp)</span><input name="price" defaultValue={p?.price} required inputMode="numeric" className="input tabular" /></label>
          <label className="field"><span>Harga modal (Rp)</span><input name="cost" defaultValue={p?.cost ?? 0} inputMode="numeric" className="input tabular" /></label>
          <label className="field"><span>Stok</span><input name="stock" type="number" min={0} defaultValue={p?.stock ?? 0} className="input tabular" /></label>
          <label className="field"><span>Kondisi</span>
            <select name="condition" defaultValue={p?.condition ?? 'Baru'} className="input">
              {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field"><span>Ukuran</span><input name="size" defaultValue={p?.size} className="input" /></label>
          <label className="field"><span>Warna</span><input name="color" defaultValue={p?.color} className="input" /></label>
          <label className="field col-span-2"><span>Bahan</span><input name="material" defaultValue={p?.material} className="input" /></label>
          <label className="field col-span-2"><span>Deskripsi</span><textarea name="description" defaultValue={p?.description} className="input" maxLength={1000} /></label>
          {err && <p className="col-span-2 text-[12px] text-accent">{err}</p>}
          <div className="col-span-2 mt-1 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-line btn-lg">batal</button>
            <button disabled={busy} className="btn btn-accent btn-lg">{busy ? 'menyimpan…' : p ? 'simpan perubahan' : 'tambah produk'}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
