import React, { useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from '../../components/feedback/ErrorMessage';
import { Notification } from '../../components/feedback/Notification';
import { clearAllToastTimers, useStore } from '../../hooks/useStore';
import { store } from '../store';
import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './ThemeProvider';

function StoreBootstrap({ children }: { children: React.ReactNode }) {
  const {
    toasts,
    isSearchOpen,
    setSearchOpen,
    dismissToast,
    pauseToast,
    resumeToast,
    refreshAuth,
    refreshCart,
    refreshWishlist,
  } = useStore();

  useEffect(() => {
    void refreshAuth();
    void refreshCart();
    void refreshWishlist();
    return () => {
      clearAllToastTimers();
    };
  }, [refreshAuth, refreshCart, refreshWishlist]);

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
  }, [isSearchOpen, setSearchOpen]);

  return (
    <>
      {children}
      <Notification
        toasts={toasts}
        onDismiss={dismissToast}
        onPause={pauseToast}
        onResume={resumeToast}
      />
    </>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <QueryProvider>
          <ThemeProvider>
            <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <StoreBootstrap>{children}</StoreBootstrap>
              </BrowserRouter>
            </MotionConfig>
          </ThemeProvider>
        </QueryProvider>
      </Provider>
    </ErrorBoundary>
  );
}
