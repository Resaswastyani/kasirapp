import type { Role } from './roles';

export type Category = { id: number; name: string; slug: string; sort: number };

export type Product = {
  id: number;
  sku: string;
  name: string;
  edition: string;
  brand: string;
  category_id: number | null;
  category: string | null;
  price: number;
  cost: number;
  stock: number;
  size: string;
  material: string;
  color: string;
  condition: string;
  description: string;
  image: string;
  is_active: boolean;
};

export type CartLine = { product: Product; qty: number };

export type PaymentMethod = 'tunai' | 'qris' | 'debit' | 'transfer';

export type SaleItem = { id: number; product_id: number | null; name: string; price: number; qty: number; subtotal: number };

export type Sale = {
  id: number;
  invoice_no: string;
  cashier_id: number;
  cashier_name: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payment_method: PaymentMethod;
  paid: number;
  change_amount: number;
  customer_name: string;
  note: string;
  status: 'selesai' | 'void';
  void_reason: string | null;
  voided_by_name: string | null;
  voided_at: string | null;
  created_at: string;
  item_count: number;
  items?: SaleItem[];
};

export type StoreSettings = {
  store_name: string;
  address: string;
  phone: string;
  tax_rate: number;
  receipt_footer: string;
};

export type UserRow = {
  id: number;
  name: string;
  username: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
};
