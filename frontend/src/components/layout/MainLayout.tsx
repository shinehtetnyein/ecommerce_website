import React from 'react';
import { CartDrawer } from '../../features/cart/components/CartDrawer';
import { QuickViewModal } from '../../features/products/components/QuickViewModal';
import { SearchOverlay } from '../../features/products/components/SearchOverlay';
import { PageTransition } from '../common/PageTransition';
import { Footer } from './Footer';
import { Header } from './Header';

interface MainLayoutProps {
  transitionKey: string;
  onExitComplete: () => void;
  children: React.ReactNode;
}

export function MainLayout({
  transitionKey,
  onExitComplete,
  children,
}: MainLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)] text-[var(--text-main)]">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-[60] rounded-lg bg-[var(--brand-solid)] px-4 py-2 text-sm font-medium text-[var(--brand-solid-text)] shadow-lg"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageTransition transitionKey={transitionKey} onExitComplete={onExitComplete}>
          {children}
        </PageTransition>
      </main>
      <Footer />
      <SearchOverlay />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}
