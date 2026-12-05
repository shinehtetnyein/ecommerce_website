import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { CartSummary, Product, User } from '../types';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  cart: CartSummary;
  wishlistIds: number[];
  wishlistProducts: Product[];
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  recentlyViewedIds: number[];
  toasts: ToastMessage[];
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  refreshAuth: () => Promise<void>;
  refreshCart: (deliveryMethod?: 'standard' | 'express' | 'pickup', promoCode?: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: number, color?: string, qty?: number, openDrawer?: boolean) => Promise<boolean>;
  updateCartQty: (cartItemId: number, qty: number) => Promise<void>;
  removeCartItem: (cartItemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  recordRecentlyViewed: (productId: number) => void;
  logoutUser: () => Promise<void>;
}

const EMPTY_CART: CartSummary = {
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

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<number[]>(() => {
    try {
      const saved = sessionStorage.getItem('va_recently_viewed');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: User | null }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshCart = useCallback(
    async (
      deliveryMethod: 'standard' | 'express' | 'pickup' = 'standard',
      promoCode = ''
    ) => {
      try {
        const params = new URLSearchParams({ deliveryMethod });
        if (promoCode) params.set('promoCode', promoCode);
        const data = await apiRequest<CartSummary>(`/api/cart?${params.toString()}`);
        setCart(data);
      } catch {
        // Keep current cart state on transient failure
      }
    },
    []
  );

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await apiRequest<{ productIds: number[]; products: Product[] }>(
        '/api/wishlist'
      );
      setWishlistIds(data.productIds);
      setWishlistProducts(data.products);
    } catch {
      // Ignore transient error
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshCart();
    refreshWishlist();
  }, [refreshAuth, refreshCart, refreshWishlist]);

  // Global "/" search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !isSearchOpen &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen]);

  const addToCart = useCallback(
    async (productId: number, color?: string, qty = 1, openDrawer = true) => {
      try {
        const data = await apiRequest<CartSummary>('/api/cart', {
          method: 'POST',
          body: JSON.stringify({ productId, color, qty }),
        });
        setCart(data);
        addToast('Added to bag', 'success');
        if (openDrawer) setCartOpen(true);
        return true;
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to add item to bag',
          'error'
        );
        return false;
      }
    },
    [addToast]
  );

  const updateCartQty = useCallback(
    async (cartItemId: number, qty: number) => {
      try {
        const data = await apiRequest<CartSummary>(`/api/cart/${cartItemId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            qty,
            deliveryMethod: cart.deliveryMethod,
            promoCode: cart.appliedPromo?.code || '',
          }),
        });
        setCart(data);
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to update quantity',
          'error'
        );
      }
    },
    [addToast, cart.appliedPromo?.code, cart.deliveryMethod]
  );

  const removeCartItem = useCallback(
    async (cartItemId: number) => {
      try {
        const data = await apiRequest<CartSummary>(`/api/cart/${cartItemId}`, {
          method: 'DELETE',
        });
        setCart(data);
        addToast('Removed from bag', 'info');
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : 'Unable to remove item',
          'error'
        );
      }
    },
    [addToast]
  );

  const toggleWishlist = useCallback(
    async (productId: number) => {
      try {
        const data = await apiRequest<{
          wishlisted: boolean;
          productIds: number[];
          products: Product[];
        }>('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        setWishlistIds(data.productIds);
        setWishlistProducts(data.products);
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
    [addToast]
  );

  const recordRecentlyViewed = useCallback((productId: number) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 6);
      try {
        sessionStorage.setItem('va_recently_viewed', JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const logoutUser = useCallback(async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
    await refreshCart();
    await refreshWishlist();
    addToast('Signed out', 'info');
  }, [addToast, refreshCart, refreshWishlist]);

  return (
    <StoreContext.Provider
      value={{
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
        setCartOpen,
        setSearchOpen,
        setQuickViewProduct,
        addToast,
        refreshAuth,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartQty,
        removeCartItem,
        toggleWishlist,
        recordRecentlyViewed,
        logoutUser,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg transition-all ${
              t.tone === 'error'
                ? 'bg-[#DC2626] text-white'
                : t.tone === 'info'
                  ? 'bg-[#1F2937] text-white'
                  : 'bg-[#111827] text-white'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
