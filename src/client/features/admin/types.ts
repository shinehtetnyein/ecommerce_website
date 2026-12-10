export type AdminTab = 'overview' | 'orders' | 'products' | 'customers' | 'messages' | 'settings';

export interface NewProductFormState {
  name: string;
  category: string;
  brand: string;
  color: string;
  hex: string;
  price: string;
  originalPrice: string;
  stock_qty: string;
  description: string;
  processor: string;
  memory: string;
  storage: string;
  display: string;
  graphics: string;
  weight: string;
}

export const INITIAL_NEW_PRODUCT: NewProductFormState = {
  name: '',
  category: 'Ultrabooks',
  brand: 'Dell',
  color: 'Platinum Silver',
  hex: '#D1D5DB',
  price: '',
  originalPrice: '',
  stock_qty: '10',
  description: '',
  processor: 'Intel Core Ultra 7 155H',
  memory: '16GB LPDDR5x',
  storage: '1TB NVMe SSD',
  display: '14.5" 3.2K OLED 120Hz',
  graphics: 'Intel Arc Graphics',
  weight: '1.68 kg',
};

export interface NewVariantFormState {
  product_id: string;
  color: string;
  hex: string;
  stock_qty: string;
}

export interface EditVariantFormState {
  name: string;
  category: string;
  brand: string;
  price: string;
  color: string;
  hex: string;
  stock_qty: string;
}
