import { Suspense, lazy, useCallback, useEffect, useRef } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { PageTransition } from '../components/common/PageTransition';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { AdminShellSkeleton, LoadingSpinner } from '../components/feedback/LoadingSpinner';
import { MainLayout } from '../components/layout/MainLayout';

const AdminPage = lazy(() =>
  import('../features/admin/pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const ResetPasswordPage = lazy(() =>
  import('../features/auth/pages/ResetPasswordPage').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const VerifyEmailPage = lazy(() =>
  import('../features/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const CartPage = lazy(() =>
  import('../features/cart/pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('../features/checkout/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const ContactPage = lazy(() =>
  import('../features/contact/pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AboutPage = lazy(() =>
  import('../features/home/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const HomePage = lazy(() =>
  import('../features/home/pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const NotFoundPage = lazy(() =>
  import('../features/home/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const TrackOrderPage = lazy(() =>
  import('../features/orders/pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const ProductDetailPage = lazy(() =>
  import('../features/products/pages/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const ShopPage = lazy(() =>
  import('../features/products/pages/ShopPage').then((m) => ({ default: m.ShopPage }))
);
const AccountPage = lazy(() =>
  import('../features/profile/pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);

const ROUTE_ALIAS_KEYS: Record<string, string> = {
  '/wishlist': '/account',
  '/ecommerce/shop': '/shop',
  '/ecommerce/cart': '/cart',
  '/ecommerce/checkout': '/checkout',
  '/ecommerce/login': '/account',
  '/ecommerce/register': '/account',
  '/ecommerce/profile': '/account',
  '/ecommerce/contact': '/contact',
};

function getCanonicalPath(pathname: string): string {
  return ROUTE_ALIAS_KEYS[pathname] ?? pathname;
}

export function AppRouter() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const canonicalPath = getCanonicalPath(location.pathname);
  const shopScopeRef = useRef('');

  if (canonicalPath !== '/shop') {
    shopScopeRef.current = '';
  } else if (navigationType !== 'REPLACE') {
    const params = new URLSearchParams(location.search);
    const category = params.get('category') ?? '';
    const collection = params.get('collection') ?? '';
    shopScopeRef.current = category || collection ? `${category}|${collection}` : '';
  }

  const routeTransitionKey =
    canonicalPath === '/shop' && shopScopeRef.current
      ? `/shop:${shopScopeRef.current}`
      : canonicalPath;

  const prevTransitionKeyRef = useRef(routeTransitionKey);
  const prevSearchRef = useRef(location.search);

  useEffect(() => {
    const keyChanged = prevTransitionKeyRef.current !== routeTransitionKey;
    const searchChanged = prevSearchRef.current !== location.search;
    prevTransitionKeyRef.current = routeTransitionKey;
    prevSearchRef.current = location.search;

    if (!keyChanged && searchChanged) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [routeTransitionKey, location.search]);

  const handleExitComplete = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <PageTransition
      transitionKey={isAdminRoute ? 'admin' : 'storefront'}
      slide={false}
      onExitComplete={handleExitComplete}
    >
      {isAdminRoute ? (
        <Suspense fallback={<AdminShellSkeleton />}>
          <Routes>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </Suspense>
      ) : (
        <MainLayout transitionKey={routeTransitionKey} onExitComplete={handleExitComplete}>
          <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/account" element={<AccountPage />} />
              <Route
                path="/account/profile"
                element={
                  <ProtectedRoute>
                    <AccountPage defaultTab="profile" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/addresses"
                element={
                  <ProtectedRoute>
                    <AccountPage defaultTab="addresses" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/security"
                element={
                  <ProtectedRoute>
                    <AccountPage defaultTab="security" />
                  </ProtectedRoute>
                }
              />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/wishlist" element={<Navigate to="/account?tab=wishlist" replace />} />
              <Route path="/orders/track" element={<TrackOrderPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />

              {/* Backward-compatible route aliases from legacy storefront */}
              <Route path="/ecommerce" element={<HomePage />} />
              <Route path="/ecommerce/shop" element={<Navigate to="/shop" replace />} />
              <Route path="/ecommerce/cart" element={<Navigate to="/cart" replace />} />
              <Route path="/ecommerce/checkout" element={<Navigate to="/checkout" replace />} />
              <Route path="/ecommerce/login" element={<Navigate to="/account" replace />} />
              <Route path="/ecommerce/register" element={<Navigate to="/account" replace />} />
              <Route path="/ecommerce/profile" element={<Navigate to="/account" replace />} />
              <Route path="/ecommerce/contact" element={<Navigate to="/contact" replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </MainLayout>
      )}
    </PageTransition>
  );
}
