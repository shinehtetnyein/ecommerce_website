import type { CartItem, CartSummary, DeliveryMethod, Product, ToastMessage } from '../../types';

export type { CartItem, CartSummary, DeliveryMethod };

export const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  originalSubtotal: 0,
  productSavings: 0,
  discountAmount: 0,
  appliedPromo: null,
  promoError: null,
  deliveryMethod: 'standard',
  shippingCost: 0,
  freeShippingThreshold: 1000,
  taxAmount: 0,
  totalAmount: 0,
};

export interface CartUiState {
  summary: CartSummary;
  wishlistIds: number[];
  wishlistProducts: Product[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  recentlyViewedIds: number[];
  toasts: ToastMessage[];
}
