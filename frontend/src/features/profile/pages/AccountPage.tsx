import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Heart,
  LogOut,
  MailWarning,
  MapPin,
  Package,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProductGrid } from '../../products/components/ProductGrid';
import { EmptyState } from '../../../components/common/EmptyState';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { useStore } from '../../../hooks/useStore';
import { AddressesTab } from '../components/AddressesTab';
import { GuestAccountView } from '../../auth/components/GuestAccountView';
import { OrdersTab } from '../../orders/components/OrdersTab';
import { ProfileTab } from '../components/ProfileTab';
import { SecurityTab } from '../components/SecurityTab';
import { useDebounce } from '../../../hooks/useDebounce';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { setAuthToken } from '../../../services/storage/tokenStorage';
import type { Order, OrdersListResponse, PaginationMeta, SavedAddress } from '../../../types';

type AccountTab = 'orders' | 'wishlist' | 'addresses' | 'profile' | 'security';

const DEFAULT_PAGINATION: PaginationMeta = {
  currentPage: 1,
  totalPages: 1,
  totalItems: 0,
  perPage: 5,
  hasMore: false,
};

export function AccountPage({ defaultTab }: { defaultTab?: AccountTab } = {}) {
  useDocumentTitle('Account');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as AccountTab) || defaultTab || 'orders';
  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [verificationPreviewUrl, setVerificationPreviewUrl] = useState<string | null>(null);
  const [sendingVerification, setSendingVerification] = useState(false);
  const {
    user,
    authLoading,
    wishlistProducts,
    refreshAuth,
    refreshCart,
    refreshWishlist,
    logoutUser,
    addToast,
  } = useStore();

  const [authBusy, setAuthBusy] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersPagination, setOrdersPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [orderSort, setOrderSort] = useState('newest');
  const [orderPage, setOrderPage] = useState(1);
  const debouncedOrderSearch = useDebounce(orderSearch.trim(), 300);

  const [pendingCancelOrderId, setPendingCancelOrderId] = useState<string | null>(null);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [pendingDeleteAddress, setPendingDeleteAddress] = useState<SavedAddress | null>(null);
  const [deletingAddress, setDeletingAddress] = useState(false);

  useEffect(() => {
    const qTab = searchParams.get('tab') as AccountTab | null;
    if (qTab) setTab(qTab);
    else if (defaultTab) setTab(defaultTab);
  }, [defaultTab, searchParams]);

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      setOrdersLoading(true);
      setOrdersError('');
      try {
        const params = new URLSearchParams({
          page: String(orderPage),
          limit: '5',
          sort: orderSort,
        });
        if (debouncedOrderSearch) params.set('q', debouncedOrderSearch);
        if (orderStatus !== 'all') params.set('status', orderStatus);

        const res = await apiRequest<OrdersListResponse>(`/api/orders?${params.toString()}`, {
          signal,
        });
        setOrders(res.orders);
        setOrdersPagination(res.pagination || DEFAULT_PAGINATION);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setOrdersError(err instanceof Error ? err.message : 'Unable to load orders');
      } finally {
        if (!signal?.aborted) setOrdersLoading(false);
      }
    },
    [debouncedOrderSearch, orderPage, orderSort, orderStatus]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [user, loadOrders]);

  const handleLogin = async (email: string, password: string) => {
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.token) setAuthToken(res.token);
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist(), loadOrders()]);
      addToast('Signed in successfully', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Sign in failed', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (input: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) => {
    setAuthBusy(true);
    try {
      const res = await apiRequest<{ token?: string; verificationPreviewUrl?: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(input),
        }
      );
      if (res.token) setAuthToken(res.token);
      if (res.verificationPreviewUrl) {
        setVerificationPreviewUrl(res.verificationPreviewUrl);
      }
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist(), loadOrders()]);
      addToast('Account created. Please verify your email address.', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setSendingVerification(true);
    try {
      const res = await apiRequest<{ previewUrl?: string; message: string }>(
        '/api/auth/resend-verification',
        { method: 'POST' }
      );
      if (res.previewUrl) setVerificationPreviewUrl(res.previewUrl);
      addToast(res.message, 'info');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Unable to send verification link',
        'error'
      );
    } finally {
      setSendingVerification(false);
    }
  };

  const confirmCancelOrder = async () => {
    if (!pendingCancelOrderId) return;
    setCancellingOrder(true);
    try {
      await apiRequest(`/api/orders/${pendingCancelOrderId}/cancel`, { method: 'POST' });
      await loadOrders();
      addToast(`Order ${pendingCancelOrderId} cancelled`, 'info');
      setPendingCancelOrderId(null);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    } finally {
      setCancellingOrder(false);
    }
  };

  const handleProfileSave = async (name: string, email: string, phone: string) => {
    try {
      await apiRequest('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, email, phone }),
      });
      await refreshAuth();
      addToast('Profile updated', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleAddAddress = async (input: {
    label: string;
    recipient: string;
    phone: string;
    address: string;
    city: string;
    region: string;
    postalCode: string;
    isDefault: boolean;
  }) => {
    try {
      await apiRequest('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await refreshAuth();
      addToast('Address saved', 'success');
      return true;
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to save address', 'error');
      return false;
    }
  };

  const confirmDeleteAddress = async () => {
    if (!pendingDeleteAddress) return;
    setDeletingAddress(true);
    try {
      await apiRequest(`/api/account/addresses/${pendingDeleteAddress.id}`, { method: 'DELETE' });
      await refreshAuth();
      addToast('Address removed', 'info');
      setPendingDeleteAddress(null);
    } catch {
      addToast('Unable to remove address', 'error');
    } finally {
      setDeletingAddress(false);
    }
  };

  const handlePasswordChange = async (currentPassword: string, newPassword: string) => {
    try {
      const res = await apiRequest<{ token?: string }>('/api/account/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.token) setAuthToken(res.token);
      addToast('Password updated. Prior device tokens invalidated.', 'success');
      return true;
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Password update failed', 'error');
      return false;
    }
  };

  const handleLogoutAll = async () => {
    try {
      await apiRequest('/api/auth/logout-all', { method: 'POST' });
      setAuthToken(null);
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
      addToast('Signed out from all devices and revoked API tokens', 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to revoke sessions', 'error');
    }
  };

  if (authLoading) {
    return (
      <div role="status" aria-label="Loading account" className="mx-auto max-w-5xl px-4 py-16">
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--bg-muted)]" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <GuestAccountView
          wishlistProducts={wishlistProducts}
          orders={orders}
          authBusy={authBusy}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onCancelOrder={(orderId) => setPendingCancelOrderId(orderId)}
        />
        <ConfirmDialog
          open={Boolean(pendingCancelOrderId)}
          title="Cancel order?"
          description={`Are you sure you want to cancel order ${pendingCancelOrderId ?? ''}? Stock will be released back to inventory.`}
          confirmLabel="Cancel Order"
          tone="danger"
          loading={cancellingOrder}
          onConfirm={confirmCancelOrder}
          onCancel={() => setPendingCancelOrderId(null)}
        />
      </>
    );
  }

  const navTabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: 'orders', label: 'Orders & Tracking', icon: <Package className="h-4 w-4 shrink-0" aria-hidden="true" /> },
    { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: <Heart className="h-4 w-4 shrink-0" aria-hidden="true" /> },
    { id: 'addresses', label: 'Saved Addresses', icon: <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> },
    { id: 'profile', label: 'Profile Details', icon: <UserIcon className="h-4 w-4 shrink-0" aria-hidden="true" /> },
    { id: 'security', label: 'Password', icon: <Shield className="h-4 w-4 shrink-0" aria-hidden="true" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
              {user.name}
            </h1>
            {user.role === 'vip' && (
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[var(--accent-text)]">
                VIP
              </span>
            )}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--text-muted)]">
            <span>{user.email}</span>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-text)]">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                Unverified
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={logoutUser}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign Out
        </button>
      </div>

      {!user.emailVerified && (
        <div
          role="region"
          aria-label="Email verification notice"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4"
        >
          <div className="flex items-start gap-3">
            <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-main)]">
                Verify your email address
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Confirm ownership of {user.email} to secure password recovery and order alerts.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {verificationPreviewUrl && (
              <Link
                to={verificationPreviewUrl}
                className="rounded-xl bg-[var(--brand-solid)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
              >
                Verify Email Now
              </Link>
            )}
            <button
              type="button"
              disabled={sendingVerification}
              onClick={handleResendVerification}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-muted)] disabled:opacity-60"
            >
              {sendingVerification ? 'Generating...' : 'Send Verification Link'}
            </button>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Account sections"
            className="flex gap-1.5 overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 lg:flex-col"
          >
            {navTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={tab === item.id ? 'page' : undefined}
                onClick={() => {
                  setTab(item.id);
                  setSearchParams({ tab: item.id });
                }}
                className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors lg:w-full ${
                  tab === item.id
                    ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9">
          {tab === 'orders' && (
            <OrdersTab
              orders={orders}
              pagination={ordersPagination}
              loading={ordersLoading}
              error={ordersError}
              search={orderSearch}
              status={orderStatus}
              sort={orderSort}
              onSearchChange={(val) => {
                setOrderSearch(val);
                setOrderPage(1);
              }}
              onStatusChange={(val) => {
                setOrderStatus(val);
                setOrderPage(1);
              }}
              onSortChange={(val) => {
                setOrderSort(val);
                setOrderPage(1);
              }}
              onPageChange={setOrderPage}
              onRetry={() => loadOrders()}
              onResetFilters={() => {
                setOrderSearch('');
                setOrderStatus('all');
                setOrderSort('newest');
                setOrderPage(1);
              }}
              onCancelOrder={(orderId) => setPendingCancelOrderId(orderId)}
            />
          )}

          {tab === 'wishlist' && (
            <div>
              <h2 className="mb-4 font-display text-xl font-bold text-[var(--text-main)]">
                Saved Wishlist
              </h2>
              {wishlistProducts.length === 0 ? (
                <EmptyState
                  title="Your wishlist is empty"
                  description="Save laptops you are comparing to revisit them anytime."
                  actionLabel="Explore Catalog"
                  actionTo="/shop"
                />
              ) : (
                <ProductGrid products={wishlistProducts} columns={3} />
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <AddressesTab
              addresses={user.addresses}
              onAddAddress={handleAddAddress}
              onDeleteAddress={(addr) => setPendingDeleteAddress(addr)}
            />
          )}

          {tab === 'profile' && <ProfileTab user={user} onSaveProfile={handleProfileSave} />}

          {tab === 'security' && (
            <SecurityTab onChangePassword={handlePasswordChange} onLogoutAll={handleLogoutAll} />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingCancelOrderId)}
        title="Cancel order?"
        description={`Are you sure you want to cancel order ${pendingCancelOrderId ?? ''}? Reserved stock will be restored immediately.`}
        confirmLabel="Cancel Order"
        tone="danger"
        loading={cancellingOrder}
        onConfirm={confirmCancelOrder}
        onCancel={() => setPendingCancelOrderId(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteAddress)}
        title="Remove saved address?"
        description={`Remove "${pendingDeleteAddress?.label ?? ''}" (${pendingDeleteAddress?.address ?? ''}) from your saved addresses?`}
        confirmLabel="Remove"
        tone="danger"
        loading={deletingAddress}
        onConfirm={confirmDeleteAddress}
        onCancel={() => setPendingDeleteAddress(null)}
      />
    </div>
  );
}
