import { listProducts } from '@/lib/queries';
import { PosView } from '@/components/pos/PosView';

export const metadata = { title: 'Kasir' };

export default async function KasirPage() {
  const products = await listProducts();
  return <PosView products={products} />;
}
