import { listCategories, listProducts } from '@/lib/queries';
import { Page, PageHeader } from '@/components/ui/Page';
import { ProductsView } from '@/components/products/ProductsView';

export const metadata = { title: 'Produk' };

export default async function ProdukPage({ searchParams }: { searchParams: Promise<{ stok?: string }> }) {
  const sp = await searchParams;
  const [products, categories] = await Promise.all([listProducts({ includeInactive: true }), listCategories()]);
  const active = products.filter((p) => p.is_active);
  const value = active.reduce((s, p) => s + p.stock * p.cost, 0);
  return (
    <Page>
      <PageHeader eyebrow="Katalog & stok" lines={['Produk']} accent={`${active.length} barang aktif`} />
      <ProductsView products={products} categories={categories} initialStock={sp.stok === 'menipis' ? 'low' : ''} stockValue={value} />
    </Page>
  );
}
