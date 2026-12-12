import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  getRecentlyViewedIds,
  saveRecentlyViewedIds,
} from '../../services/storage/sessionStorage';
import type { CartSummary, Product, ToastMessage } from '../../types';
import { EMPTY_CART, type CartUiState } from './types';

const initialState: CartUiState = {
  summary: EMPTY_CART,
  wishlistIds: [],
  wishlistProducts: [],
  isCartOpen: false,
  isSearchOpen: false,
  quickViewProduct: null,
  recentlyViewedIds: getRecentlyViewedIds(),
  toasts: [],
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    setCartSummary(state, action: PayloadAction<CartSummary>) {
      state.summary = action.payload;
    },
    setWishlistState(
      state,
      action: PayloadAction<{ productIds: number[]; products: Product[] }>
    ) {
      state.wishlistIds = action.payload.productIds;
      state.wishlistProducts = action.payload.products;
    },
    setCartOpenState(state, action: PayloadAction<boolean>) {
      state.isCartOpen = action.payload;
    },
    setSearchOpenState(state, action: PayloadAction<boolean>) {
      state.isSearchOpen = action.payload;
    },
    setQuickViewProductState(state, action: PayloadAction<Product | null>) {
      state.quickViewProduct = action.payload;
    },
    recordRecentlyViewedId(state, action: PayloadAction<number>) {
      const next = [
        action.payload,
        ...state.recentlyViewedIds.filter((id) => id !== action.payload),
      ].slice(0, 6);
      state.recentlyViewedIds = next;
      saveRecentlyViewedIds(next);
    },
    pushToast(state, action: PayloadAction<ToastMessage>) {
      const next = [...state.toasts, action.payload];
      state.toasts = next.length > 4 ? next.slice(next.length - 4) : next;
    },
    removeToast(state, action: PayloadAction<number>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  setCartSummary,
  setWishlistState,
  setCartOpenState,
  setSearchOpenState,
  setQuickViewProductState,
  recordRecentlyViewedId,
  pushToast,
  removeToast,
} = cartSlice.actions;

export default cartSlice.reducer;
