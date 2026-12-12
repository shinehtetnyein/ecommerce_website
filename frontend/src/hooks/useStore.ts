import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchCurrentUser, logoutCurrentUser } from '../features/auth/authSlice';
import {
  pushToast,
  recordRecentlyViewedId,
  removeToast,
  setCartOpenState,
  setCartSummary,
  setQuickViewProductState,
  setSearchOpenState,
  setWishlistState,
} from '../features/cart/cartSlice';
import { cartService } from '../features/cart/services/cartService';
import { wishlistService } from '../features/wishlist/services/wishlistService';
import type { DeliveryMethod, Product } from '../types';
import { useAppDispatch, useAppSelector } from './useAppDispatch';

const toastTimers = new Map<number, number>();

export function pauseToastTimer(id: number): void {
  const timer = toastTimers.get(id);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    toastTimers.delete(id);
  }
}

export function clearAllToastTimers(): void {
  toastTimers.forEach((timer) => window.clearTimeout(timer));
  toastTimers.clear();
}

export function useStore() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();

  const { user, authLoading } = useAppSelector((state) => state.auth);
  const {
    summary: cart,
    wishlistIds,
    wishlistProducts,
    isCartOpen,
    isSearchOpen,
    quickViewProduct,
    recentlyViewedIds,
    toasts,
  } = useAppSelector((state) => state.cart);

  const dismissToast = useCallback(
    (id: number) => {
      pauseToastTimer(id);
      dispatch(removeToast(id));
    },
    [dispatch]
  );

  const scheduleToastDismiss = useCallback(
    (id: number, delayMs = 3800) => {
      pauseToastTimer(id);
      const timer = window.setTimeout(() => {
        toastTimers.delete(id);
        dispatch(removeToast(id));
      }, delayMs);
      toastTimers.set(id, timer);
    },
    [dispatch]
  );

  const addToast = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      dispatch(pushToast({ id, text, tone }));
      scheduleToastDismiss(id, 3800);
    },
    [dispatch, scheduleToastDismiss]
  );

  const resumeToast = useCallback(
    (id: number) => {
      scheduleToastDismiss(id, 2400);
    },
    [scheduleToastDismiss]
  );

  const refreshAuth = useCallback(async () => {
    await dispatch(fetchCurrentUser());
  }, [dispatch]);

  const refreshCart = useCallback(
    async (deliveryMethod: DeliveryMethod = 'standard', promoCode = '') => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ['cart', deliveryMethod, promoCode],
          queryFn: () => cartService.getCart(deliveryMethod, promoCode),
          staleTime: 0,
        });
        dispatch(setCartSummary(data));
      } catch {
        // Keep current cart state on transient failure
      }
    },
    [dispatch, queryClient]
  );

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await queryClient.fetchQuery({
        queryKey: ['wishlist'],
        queryFn: wishlistService.getWishlist,
        staleTime: 0,
      });
      dispatch(setWishlistState({ productIds: data.productIds, products: data.products }));
    } catch {
      // Ignore transient error
    }
  }, [dispatch, queryClient]);

  const addToCart = useCallback(
    async (productId: number, color?: string, qty = 1, openDrawer = false) => {
      try {
        const data = await cartService.addItem({ productId, color, qty });
        dispatch(setCartSummary(data));
        addToast('Added to bag', 'success');
        if (openDrawer) dispatch(setCartOpenState(true));
        return true;
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to add item to bag',
          'error'
        );
        return false;
      }
    },
    [addToast, dispatch]
  );

  const updateCartQty = useCallback(
    async (cartItemId: number, qty: number) => {
      try {
        const data = await cartService.updateItemQty(cartItemId, {
          qty,
          deliveryMethod: cart.deliveryMethod,
          promoCode: cart.appliedPromo?.code || '',
        });
        dispatch(setCartSummary(data));
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to update quantity',
          'error'
        );
      }
    },
    [addToast, cart.appliedPromo?.code, cart.deliveryMethod, dispatch]
  );

  const removeCartItem = useCallback(
    async (cartItemId: number) => {
      try {
        const data = await cartService.removeItem(cartItemId);
        dispatch(setCartSummary(data));
        addToast('Removed from bag', 'info');
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to remove item',
          'error'
        );
      }
    },
    [addToast, dispatch]
  );

  const toggleWishlist = useCallback(
    async (productId: number) => {
      try {
        const data = await wishlistService.toggle(productId);
        dispatch(setWishlistState({ productIds: data.productIds, products: data.products }));
        addToast(
          data.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist',
          'info'
        );
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to update wishlist',
          'error'
        );
      }
    },
    [addToast, dispatch]
  );

  const recordRecentlyViewed = useCallback(
    (productId: number) => {
      dispatch(recordRecentlyViewedId(productId));
    },
    [dispatch]
  );

  const logoutUser = useCallback(async () => {
    try {
      await dispatch(logoutCurrentUser()).unwrap();
      await Promise.all([refreshCart(), refreshWishlist()]);
      addToast('Signed out', 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to sign out right now', 'error');
    }
  }, [addToast, dispatch, refreshCart, refreshWishlist]);

  return {
    user,
    authLoading,
    cart,
    wishlistIds,
    wishlistProducts,
    isCartOpen,
    isSearchOpen,
    quickViewProduct,
    recentlyViewedIds,
    toasts,
    setCartOpen: (open: boolean) => dispatch(setCartOpenState(open)),
    setSearchOpen: (open: boolean) => dispatch(setSearchOpenState(open)),
    setQuickViewProduct: (product: Product | null) => dispatch(setQuickViewProductState(product)),
    addToast,
    dismissToast,
    pauseToast: pauseToastTimer,
    resumeToast,
    refreshAuth,
    refreshCart,
    refreshWishlist,
    addToCart,
    updateCartQty,
    removeCartItem,
    toggleWishlist,
    recordRecentlyViewed,
    logoutUser,
  };
}
