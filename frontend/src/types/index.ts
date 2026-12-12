import type { AccountStatus, AdminRole, Permission, UserRole } from '../constants/permissions';

export {
  ADMIN_ROLE_LABELS,
  ADMIN_ROLE_VALUES,
  getPermissionsForRole,
  hasPermission,
  ROLE_PERMISSIONS,
} from '../constants/permissions';
export type { AccountStatus, AdminRole, Permission, UserRole };

export type DeliveryMethod = 'standard' | 'express' | 'pickup';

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
  createdAt?: string;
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
  stockqty: number;
  totalStock: number;
  discountPercent: number;
  variants: ProductVariant[];
  createdAt: string;
}

export interface ProductReview {
  id: number;
  product_id: number;
  user_id?: number | null;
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
  variant_id?: number;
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
  deliveryMethod: DeliveryMethod;
  shippingCost: number;
  freeShippingThreshold: number;
  taxAmount: number;
  totalAmount: number;
}

export interface SavedAddress {
  id: number;
  user_id?: number;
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
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  addresses: SavedAddress[];
  createdAt?: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  status: AccountStatus;
  permissions: readonly Permission[];
}

export interface OrderItem {
  id: number;
  order_id: string;
  product_id: number | null;
  productName: string;
  unitPrice: number;
  color: string;
  qty: number;
  img_name?: string;
  imageUrl: string;
  lineTotal: number;
  createdAt?: string;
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
  deliveryMethod: DeliveryMethod;
  shippingCost: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  promoCode?: string | null;
  order_status: OrderStatus;
  payment: PaymentMethod;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
  hasMore: boolean;
}

export interface PaginationResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
}

export interface ProductsResponse extends PaginationResult<Product> {
  facets: {
    categories: string[];
    brands: string[];
    minPrice: number;
    maxPrice: number;
  };
}

export interface ProductReviewsResponse {
  reviews: ProductReview[];
  pagination: PaginationMeta;
}

export interface OrdersListResponse {
  orders: Order[];
  pagination: PaginationMeta;
}

export interface AdminInventoryResponse {
  variants: AdminVariantRow[];
  products: Product[];
  pagination: PaginationMeta;
  facets?: {
    categories: string[];
    brands: string[];
  };
}

export interface AdminCustomersResponse {
  customers: AdminCustomerRow[];
  pagination: PaginationMeta;
}

export interface AdminMessagesResponse {
  messages: SupportMessageRow[];
  pagination: PaginationMeta;
}

export interface ProductDetailResponse {
  product: Product;
  reviews: ProductReview[];
  related: Product[];
  recommended: Product[];
}

export interface WishlistResponse {
  wishlisted?: boolean;
  productIds: number[];
  products: Product[];
}

export interface DashboardData {
  kpis: {
    users: number;
    pendingOrders: number;
    totalOrders: number;
    totalRevenue: number;
    messages: number;
    totalStock: number;
    productsCount: number;
  };
  daySeries: Array<{ label: string; revenue: number; orders: number }>;
  recentOrders: Order[];
}

export interface AdminVariantRow {
  pd_id: number;
  product_id: number;
  name: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  imageUrl: string;
  color: string;
  hex: string;
  stock_qty: number;
  deletedAt?: string | null;
}

export interface AdminCustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  deletedAt?: string | null;
  ordersCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface SupportMessageRow {
  id: number;
  user: number | null;
  senderName: string;
  senderEmail: string;
  subject: string;
  msg: string;
  createdAt: string;
}

export interface CategorySummary {
  name: string;
  slug: string;
  productCount: number;
  minPrice: number;
  maxPrice: number;
}

export interface BrandSummary {
  name: string;
  slug: string;
  productCount: number;
}

export interface ShippingOption {
  method: DeliveryMethod;
  label: string;
  description: string;
  cost: number;
  estimatedDays: string;
}

export interface PaymentMethodInfo {
  method: PaymentMethod;
  initialStatus: PaymentStatus;
  label: string;
  description: string;
}

export interface CouponInfo {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  label: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}
