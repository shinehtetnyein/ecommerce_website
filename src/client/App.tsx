import { useCallback, useEffect, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { PageTransition } from './components/PageTransition';
import { QuickViewModal } from './components/QuickViewModal';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SearchOverlay } from './components/SearchOverlay';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { StoreProvider } from './context/StoreContext';
import { ThemeProvider } from './context/ThemeContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ShopPage } from './pages/ShopPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';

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

function AppShell() {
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
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
        </Routes>
      ) : (
        <div className="flex min-h-screen flex-col bg-[var(--bg-page)] text-[var(--text-main)]">
          <a
            href="#main-content"
            className="visually-hidden fixed left-3 top-3 z-[60] rounded-lg bg-[var(--brand-solid)] px-4 py-2 text-sm font-medium text-[var(--brand-solid-text)] shadow-lg"
          >
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            <PageTransition
              transitionKey={routeTransitionKey}
              onExitComplete={handleExitComplete}
            >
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
            </PageTransition>
          </main>
          <Footer />
          <SearchOverlay />
          <CartDrawer />
          <QuickViewModal />
        </div>
      )}
    </PageTransition>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <StoreProvider>
              <AppShell />
            </StoreProvider>
          </BrowserRouter>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
