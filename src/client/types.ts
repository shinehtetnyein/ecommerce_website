export interface ProductSpecs {
  processor: string;
  memory: string;
  storage: string;
  display: string;
  graphics: string;
  weight: string;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  color: string;
  hex: string;
  stock_qty: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  reviewCount: number;
  salesCount: number;
  description: string;
  specs: ProductSpecs;
  img_name: string;
  imageUrl: string;
  gallery: string[];
  isBestSeller: boolean;
  isNewArrival: boolean;
  isTrending: boolean;
  isRecommended: boolean;
  totalStock: number;
  discountPercent: number;
  variants: ProductVariant[];
  createdAt: string;
}

export interface ProductReview {
  id: number;
  product_id: number;
  author: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  name: string;
  category: string;
  brand: string;
  imageUrl: string;
  color: string;
  hex: string;
  unitPrice: number;
  originalPrice: number | null;
  qty: number;
  maxStock: number;
  lineTotal: number;
}

export interface CartSummary {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  productSavings: number;
  discountAmount: number;
  appliedPromo: { code: string; label: string } | null;
  promoError: string | null;
  deliveryMethod: 'standard' | 'express' | 'pickup';
  shippingCost: number;
  freeShippingThreshold: number;
  taxAmount: number;
  totalAmount: number;
}

export interface SavedAddress {
  id: number;
  label: string;
  recipient: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  isDefault: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  addresses: SavedAddress[];
  createdAt?: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod =
  | 'Cash On Delivery'
  | 'Bank Transfer'
  | 'Card Verification';

export type PaymentStatus =
  | 'pay_on_delivery'
  | 'awaiting_transfer'
  | 'pending_verification'
  | 'verified';

export interface OrderItem {
  id: number;
  order_id: string;
  product_id: number;
  productName: string;
  unitPrice: number;
  color: string;
  qty: number;
  imageUrl: string;
  lineTotal: number;
}

export interface Order {
  id: number;
  user_id: number | null;
  order_id: string;
  customerName: string;
  customerEmail: string;
  phone_number: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  deliveryMethod: 'standard' | 'express' | 'pickup';
  shippingCost: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  promoCode?: string;
  order_status: OrderStatus;
  payment: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}
