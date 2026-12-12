import React, { useCallback, useEffect, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { AdminShellSkeleton } from '../../../components/feedback/LoadingSpinner';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { useStore } from '../../../hooks/useStore';
import { AdminLoginView } from '../components/AdminLoginView';
import { AdminSidebar } from '../components/AdminSidebar';
import { CustomersTab } from '../components/CustomersTab';
import { MessagesTab } from '../components/MessagesTab';
import { AddProductModal } from '../components/modals/AddProductModal';
import { AddVariantModal } from '../components/modals/AddVariantModal';
import { EditVariantModal } from '../components/modals/EditVariantModal';
import { OrdersTab } from '../components/OrdersTab';
import { OverviewTab } from '../components/OverviewTab';
import { ProductsTab } from '../components/ProductsTab';
import { SettingsTab } from '../components/SettingsTab';
import {
  AdminTab,
  EditVariantFormState,
  INITIAL_NEW_PRODUCT,
  NewProductFormState,
  NewVariantFormState,
} from '../types';
import { useDebounce } from '../../../hooks/useDebounce';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { setAdminToken } from '../../../services/storage/tokenStorage';
import {
  AccountStatus,
  AdminCustomerRow,
  AdminCustomersResponse,
  AdminInventoryResponse,
  AdminMessagesResponse,
  AdminRole,
  AdminUser,
  AdminVariantRow,
  DashboardData,
  hasPermission,
  Order,
  OrdersListResponse,
  OrderStatus,
  PaginationMeta,
  PaymentStatus,
  Product,
  SupportMessageRow,
} from '../../../types';

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Operations Overview',
  orders: 'Orders & Fulfillment',
  products: 'Catalog & Stock Inventory',
  customers: 'Registered Customers',
  messages: 'Support Inbox',
  settings: 'Admin Settings',
};

const EMPTY_PAGE: PaginationMeta = {
  currentPage: 1,
  totalPages: 1,
  totalItems: 0,
  perPage: 10,
  hasMore: false,
};

export function AdminPage() {
  useDocumentTitle('Admin Operations Console');
  const { addToast } = useStore();

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authCheckError, setAuthCheckError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersPagination, setOrdersPagination] = useState<PaginationMeta>(EMPTY_PAGE);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [orderSort, setOrderSort] = useState('newest');
  const [orderPage, setOrderPage] = useState(1);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const debouncedOrderQuery = useDebounce(orderQuery.trim(), 300);

  const [variants, setVariants] = useState<AdminVariantRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productPagination, setProductPagination] = useState<PaginationMeta>(EMPTY_PAGE);
  const [productFacets, setProductFacets] = useState<{ categories: string[]; brands: string[] }>({
    categories: ['Ultrabooks', 'Gaming', 'Business', 'Everyday'],
    brands: ['XPS', 'Alienware', 'Latitude', 'Inspiron'],
  });
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [productCategory, setProductCategory] = useState('all');
  const [productBrand, setProductBrand] = useState('all');
  const [stockStatus, setStockStatus] = useState('all');
  const [productSort, setProductSort] = useState('id_asc');
  const [productPage, setProductPage] = useState(1);
  const debouncedProductQuery = useDebounce(productQuery.trim(), 300);

  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [customersPagination, setCustomersPagination] = useState<PaginationMeta>(EMPTY_PAGE);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerStatusFilter, setCustomerStatusFilter] = useState('all');
  const [customerSort, setCustomerSort] = useState('id_asc');
  const [customerPage, setCustomerPage] = useState(1);
  const debouncedCustomerQuery = useDebounce(customerQuery.trim(), 300);

  const [messages, setMessages] = useState<SupportMessageRow[]>([]);
  const [messagesPagination, setMessagesPagination] = useState<PaginationMeta>(EMPTY_PAGE);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');
  const [messageQuery, setMessageQuery] = useState('');
  const [messageSort, setMessageSort] = useState('newest');
  const [messagePage, setMessagePage] = useState(1);
  const debouncedMessageQuery = useDebounce(messageQuery.trim(), 300);

  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddVariantModal, setShowAddVariantModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState<AdminVariantRow | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [confirmVariantDelete, setConfirmVariantDelete] = useState<AdminVariantRow | null>(null);
  const [confirmCustomerDelete, setConfirmCustomerDelete] = useState<AdminCustomerRow | null>(null);
  const [confirmMessageDelete, setConfirmMessageDelete] = useState<SupportMessageRow | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [newProd, setNewProd] = useState<NewProductFormState>(INITIAL_NEW_PRODUCT);
  const [newProdImage, setNewProdImage] = useState<File | null>(null);
  const [newVar, setNewVar] = useState<NewVariantFormState>({
    product_id: '',
    color: '',
    hex: '#111827',
    stock_qty: '5',
  });
  const [editForm, setEditForm] = useState<EditVariantFormState>({
    name: '',
    category: '',
    brand: '',
    price: '',
    color: '',
    hex: '#111827',
    stock_qty: '',
  });
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' });
  const [newAdminForm, setNewAdminForm] = useState<{
    name: string;
    email: string;
    password: string;
    role: AdminRole;
  }>({ name: '', email: '', password: '', role: 'manager' });
  const [teamAdmins, setTeamAdmins] = useState<AdminUser[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [createAdminBusy, setCreateAdminBusy] = useState(false);

  const checkAdminSession = useCallback(async () => {
    setAuthChecking(true);
    setAuthCheckError(null);
    try {
      const data = await apiRequest<{ admin: AdminUser | null }>('/api/admin/me');
      setAdmin(data.admin);
      if (data.admin) {
        setProfileForm({ name: data.admin.name, email: data.admin.email, password: '' });
      }
    } catch (err) {
      setAdmin(null);
      setAuthCheckError(err instanceof Error ? err.message : 'Unable to verify admin session.');
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    checkAdminSession();
  }, [checkAdminSession]);

  const loadDashboard = useCallback(async (signal?: AbortSignal) => {
    setDashLoading(true);
    setDashError('');
    try {
      const res = await apiRequest<DashboardData>('/api/admin/dashboard', { signal });
      setDashboard(res);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setDashError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      if (!signal?.aborted) setDashLoading(false);
    }
  }, []);

  const loadOrders = useCallback(
    async (signal?: AbortSignal) => {
      setOrdersLoading(true);
      setOrdersError('');
      try {
        const params = new URLSearchParams({
          page: String(orderPage),
          limit: '8',
          sort: orderSort,
          status: orderStatusFilter,
          paymentStatus: orderPaymentFilter,
        });
        if (debouncedOrderQuery) params.set('q', debouncedOrderQuery);

        const res = await apiRequest<OrdersListResponse>(`/api/admin/orders?${params.toString()}`, {
          signal,
        });
        setOrders(res.orders);
        setOrdersPagination(res.pagination || EMPTY_PAGE);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setOrdersError(err instanceof Error ? err.message : 'Unable to load orders.');
      } finally {
        if (!signal?.aborted) setOrdersLoading(false);
      }
    },
    [debouncedOrderQuery, orderPage, orderPaymentFilter, orderSort, orderStatusFilter]
  );

  const loadProducts = useCallback(
    async (signal?: AbortSignal) => {
      setProductsLoading(true);
      setProductsError('');
      try {
        const params = new URLSearchParams({
          page: String(productPage),
          limit: '8',
          sort: productSort,
          category: productCategory,
          brand: productBrand,
          stockStatus,
        });
        if (debouncedProductQuery) params.set('q', debouncedProductQuery);

        const res = await apiRequest<AdminInventoryResponse>(
          `/api/admin/products?${params.toString()}`,
          { signal }
        );
        setVariants(res.variants);
        setProducts(res.products);
        setProductPagination(res.pagination || EMPTY_PAGE);
        if (res.facets) setProductFacets(res.facets);
        if (res.products.length > 0 && !newVar.product_id) {
          setNewVar((prev) => ({ ...prev, product_id: String(res.products[0].id) }));
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setProductsError(err instanceof Error ? err.message : 'Unable to load inventory.');
      } finally {
        if (!signal?.aborted) setProductsLoading(false);
      }
    },
    [debouncedProductQuery, newVar.product_id, productBrand, productCategory, productPage, productSort, stockStatus]
  );

  const loadCustomers = useCallback(
    async (signal?: AbortSignal) => {
      setCustomersLoading(true);
      setCustomersError('');
      try {
        const params = new URLSearchParams({
          page: String(customerPage),
          limit: '8',
          status: customerStatusFilter,
          sort: customerSort,
        });
        if (debouncedCustomerQuery) params.set('q', debouncedCustomerQuery);

        const res = await apiRequest<AdminCustomersResponse>(
          `/api/admin/customers?${params.toString()}`,
          { signal }
        );
        setCustomers(res.customers);
        setCustomersPagination(res.pagination || EMPTY_PAGE);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setCustomersError(err instanceof Error ? err.message : 'Unable to load customers.');
      } finally {
        if (!signal?.aborted) setCustomersLoading(false);
      }
    },
    [customerPage, customerSort, customerStatusFilter, debouncedCustomerQuery]
  );

  const loadMessages = useCallback(
    async (signal?: AbortSignal) => {
      setMessagesLoading(true);
      setMessagesError('');
      try {
        const params = new URLSearchParams({
          page: String(messagePage),
          limit: '6',
          sort: messageSort,
        });
        if (debouncedMessageQuery) params.set('q', debouncedMessageQuery);

        const res = await apiRequest<AdminMessagesResponse>(
          `/api/admin/messages?${params.toString()}`,
          { signal }
        );
        setMessages(res.messages);
        setMessagesPagination(res.pagination || EMPTY_PAGE);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setMessagesError(err instanceof Error ? err.message : 'Unable to load messages.');
      } finally {
        if (!signal?.aborted) setMessagesLoading(false);
      }
    },
    [debouncedMessageQuery, messagePage, messageSort]
  );

  const loadAdminAccounts = useCallback(async (signal?: AbortSignal) => {
    setTeamLoading(true);
    try {
      const res = await apiRequest<{ admins: AdminUser[] }>('/api/admin/accounts', { signal });
      setTeamAdmins(res.admins);
    } catch {
      // Ignore if role lacks admins:manage
    } finally {
      if (!signal?.aborted) setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!admin || !hasPermission(admin.permissions, 'dashboard:read')) return;
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [admin, loadDashboard]);

  useEffect(() => {
    if (!admin || !hasPermission(admin.permissions, 'orders:read')) return;
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [admin, loadOrders]);

  useEffect(() => {
    if (!admin || !hasPermission(admin.permissions, 'products:read')) return;
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [admin, loadProducts]);

  useEffect(() => {
    if (!admin || !hasPermission(admin.permissions, 'customers:read')) return;
    const controller = new AbortController();
    loadCustomers(controller.signal);
    return () => controller.abort();
  }, [admin, loadCustomers]);

  useEffect(() => {
    if (!admin || !hasPermission(admin.permissions, 'messages:read')) return;
    const controller = new AbortController();
    loadMessages(controller.signal);
    return () => controller.abort();
  }, [admin, loadMessages]);

  useEffect(() => {
    if (!admin || !hasPermission(admin.permissions, 'admins:manage')) return;
    const controller = new AbortController();
    loadAdminAccounts(controller.signal);
    return () => controller.abort();
  }, [admin, loadAdminAccounts]);

  const handleLogin = async (email: string, password: string) => {
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await apiRequest<{ admin: AdminUser; token?: string }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.token) setAdminToken(res.token);
      setAdmin(res.admin);
      setProfileForm({ name: res.admin.name, email: res.admin.email, password: '' });
      addToast(`Signed in as ${res.admin.name}`, 'success');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST' });
      setAdminToken(null);
      setAdmin(null);
      setTeamAdmins([]);
      addToast('Signed out from Admin Console', 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to sign out.', 'error');
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    payload: { order_status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await apiRequest<{ order: Order }>(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? res.order : o)));
      loadDashboard();
      addToast(`Order ${orderId} updated`, 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleCreateProduct = async () => {
    setModalBusy(true);
    setModalError(null);
    try {
      const fd = new FormData();
      Object.entries(newProd).forEach(([k, v]) => fd.append(k, v));
      if (newProdImage) fd.append('img_name', newProdImage);
      await apiRequest('/api/admin/products', { method: 'POST', body: fd });
      setShowAddProductModal(false);
      setNewProd(INITIAL_NEW_PRODUCT);
      setNewProdImage(null);
      addToast('New product created and published to storefront', 'success');
      await Promise.all([loadProducts(), loadDashboard()]);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to create product.');
    } finally {
      setModalBusy(false);
    }
  };

  const handleAddVariant = async () => {
    if (!newVar.product_id) return;
    setModalBusy(true);
    setModalError(null);
    try {
      await apiRequest(`/api/admin/products/${newVar.product_id}/variants`, {
        method: 'POST',
        body: JSON.stringify({
          color: newVar.color.trim(),
          hex: newVar.hex,
          stock_qty: Number(newVar.stock_qty),
        }),
      });
      setShowAddVariantModal(false);
      setNewVar((prev) => ({ ...prev, color: '', stock_qty: '5' }));
      addToast('Color variant added', 'success');
      await Promise.all([loadProducts(), loadDashboard()]);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to add variant.');
    } finally {
      setModalBusy(false);
    }
  };

  const handleSaveVariantEdit = async () => {
    if (!editingVariant) return;
    setModalBusy(true);
    setModalError(null);
    try {
      await apiRequest(
        `/api/admin/products/${editingVariant.product_id}/variants/${editingVariant.pd_id}`,
        { method: 'PUT', body: JSON.stringify(editForm) }
      );
      setEditingVariant(null);
      addToast('Product variant updated', 'success');
      await Promise.all([loadProducts(), loadDashboard()]);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setModalBusy(false);
    }
  };

  const executeDeleteVariant = async () => {
    if (!confirmVariantDelete) return;
    setDeletingBusy(true);
    try {
      await apiRequest(
        `/api/admin/products/${confirmVariantDelete.product_id}/variants/${confirmVariantDelete.pd_id}`,
        { method: 'DELETE' }
      );
      setConfirmVariantDelete(null);
      addToast('Variant removed', 'info');
      await Promise.all([loadProducts(), loadDashboard()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleRestoreVariant = async (row: AdminVariantRow) => {
    try {
      await apiRequest(
        `/api/admin/products/${row.product_id}/variants/${row.pd_id}/restore`,
        { method: 'POST' }
      );
      addToast(`Restored ${row.name} (${row.color})`, 'success');
      await Promise.all([loadProducts(), loadDashboard()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Restore failed.', 'error');
    }
  };

  const executeDeleteCustomer = async () => {
    if (!confirmCustomerDelete) return;
    setDeletingBusy(true);
    try {
      await apiRequest(`/api/admin/customers/${confirmCustomerDelete.id}`, { method: 'DELETE' });
      setConfirmCustomerDelete(null);
      addToast('Customer account archived', 'info');
      await Promise.all([loadCustomers(), loadDashboard()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Archive failed.', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleRestoreCustomer = async (customer: AdminCustomerRow) => {
    try {
      await apiRequest(`/api/admin/customers/${customer.id}/restore`, { method: 'POST' });
      addToast(`Restored ${customer.name}`, 'success');
      await Promise.all([loadCustomers(), loadDashboard()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Restore failed.', 'error');
    }
  };

  const handleToggleCustomerStatus = async (customer: AdminCustomerRow) => {
    const nextStatus: AccountStatus = customer.status === 'suspended' ? 'active' : 'suspended';
    try {
      await apiRequest(`/api/admin/customers/${customer.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      addToast(
        nextStatus === 'suspended'
          ? `${customer.name} suspended`
          : `${customer.name} reactivated`,
        'info'
      );
      await loadCustomers();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const executeDeleteMessage = async () => {
    if (!confirmMessageDelete) return;
    setDeletingBusy(true);
    try {
      await apiRequest(`/api/admin/messages/${confirmMessageDelete.id}`, { method: 'DELETE' });
      setConfirmMessageDelete(null);
      addToast('Message archived', 'info');
      await Promise.all([loadMessages(), loadDashboard()]);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to delete message.', 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleUpdateProfile = async () => {
    setProfileBusy(true);
    try {
      const res = await apiRequest<{ admin: AdminUser; token?: string }>('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      if (res.token) setAdminToken(res.token);
      setAdmin(res.admin);
      setProfileForm((prev) => ({ ...prev, password: '' }));
      addToast('Operator profile updated', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setProfileBusy(false);
    }
  };

  const handleCreateAdminAccount = async () => {
    setCreateAdminBusy(true);
    try {
      await apiRequest('/api/admin/accounts', {
        method: 'POST',
        body: JSON.stringify(newAdminForm),
      });
      setNewAdminForm({ name: '', email: '', password: '', role: 'manager' });
      addToast('New admin operator created', 'success');
      await loadAdminAccounts();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Failed to add operator.', 'error');
    } finally {
      setCreateAdminBusy(false);
    }
  };

  const handleUpdateAdminAccess = async (
    targetId: number,
    patch: { role?: AdminRole; status?: AccountStatus }
  ) => {
    try {
      await apiRequest(`/api/admin/accounts/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      addToast('Admin permissions updated', 'success');
      await loadAdminAccounts();
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to update operator.', 'error');
    }
  };

  if (authChecking) {
    return <AdminShellSkeleton />;
  }

  if (authCheckError && !admin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <ErrorState message={authCheckError} onRetry={checkAdminSession} />
      </div>
    );
  }

  if (!admin) {
    return <AdminLoginView onLogin={handleLogin} error={loginError} loading={loginLoading} />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-subtle)] text-[var(--text-main)] lg:flex">
      <AdminSidebar
        admin={admin}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        pendingOrders={dashboard?.kpis.pendingOrders}
        messageCount={dashboard?.kpis.messages ?? messagesPagination.totalItems}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg p-2 text-[var(--text-main)] hover:bg-[var(--bg-muted)] lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-lg font-bold text-[var(--text-main)]">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          {hasPermission(admin.permissions, 'products:write') && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowAddVariantModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Variant
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowAddProductModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-solid)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New Product
              </button>
            </div>
          )}
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-8">
          {activeTab === 'overview' && (
            <OverviewTab
              dashboard={dashboard}
              loading={dashLoading}
              error={dashError}
              onRetry={() => loadDashboard()}
              onViewAllOrders={() => setActiveTab('orders')}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersTab
              orders={orders}
              pagination={ordersPagination}
              loading={ordersLoading}
              error={ordersError}
              updatingOrderId={updatingOrderId}
              statusFilter={orderStatusFilter}
              paymentFilter={orderPaymentFilter}
              search={orderQuery}
              sort={orderSort}
              canUpdate={hasPermission(admin.permissions, 'orders:update')}
              onFilterChange={(st) => {
                setOrderStatusFilter(st);
                setOrderPage(1);
              }}
              onPaymentFilterChange={(ps) => {
                setOrderPaymentFilter(ps);
                setOrderPage(1);
              }}
              onSearchChange={(q) => {
                setOrderQuery(q);
                setOrderPage(1);
              }}
              onSortChange={(s) => {
                setOrderSort(s);
                setOrderPage(1);
              }}
              onPageChange={setOrderPage}
              onRetry={() => loadOrders()}
              onResetFilters={() => {
                setOrderStatusFilter('all');
                setOrderPaymentFilter('all');
                setOrderQuery('');
                setOrderSort('newest');
                setOrderPage(1);
              }}
              onUpdateOrder={handleUpdateOrder}
            />
          )}

          {activeTab === 'products' && (
            <ProductsTab
              variants={variants}
              pagination={productPagination}
              facets={productFacets}
              loading={productsLoading}
              error={productsError}
              query={productQuery}
              category={productCategory}
              brand={productBrand}
              stockStatus={stockStatus}
              sort={productSort}
              canWrite={hasPermission(admin.permissions, 'products:write')}
              canDelete={hasPermission(admin.permissions, 'products:delete')}
              onQueryChange={(q) => {
                setProductQuery(q);
                setProductPage(1);
              }}
              onCategoryChange={(cat) => {
                setProductCategory(cat);
                setProductPage(1);
              }}
              onBrandChange={(b) => {
                setProductBrand(b);
                setProductPage(1);
              }}
              onStockStatusChange={(st) => {
                setStockStatus(st);
                setProductPage(1);
              }}
              onSortChange={(s) => {
                setProductSort(s);
                setProductPage(1);
              }}
              onPageChange={setProductPage}
              onRetry={() => loadProducts()}
              onResetFilters={() => {
                setProductQuery('');
                setProductCategory('all');
                setProductBrand('all');
                setStockStatus('all');
                setProductSort('id_asc');
                setProductPage(1);
              }}
              onEditVariant={(row) => {
                setModalError(null);
                setEditingVariant(row);
                setEditForm({
                  name: row.name,
                  category: row.category,
                  brand: row.brand,
                  price: String(row.price),
                  color: row.color,
                  hex: row.hex,
                  stock_qty: String(row.stock_qty),
                });
              }}
              onDeleteVariant={(row) => setConfirmVariantDelete(row)}
              onRestoreVariant={handleRestoreVariant}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersTab
              customers={customers}
              pagination={customersPagination}
              loading={customersLoading}
              error={customersError}
              query={customerQuery}
              statusFilter={customerStatusFilter}
              sort={customerSort}
              canManage={hasPermission(admin.permissions, 'customers:manage')}
              canDelete={hasPermission(admin.permissions, 'customers:delete')}
              onQueryChange={(q) => {
                setCustomerQuery(q);
                setCustomerPage(1);
              }}
              onStatusFilterChange={(st) => {
                setCustomerStatusFilter(st);
                setCustomerPage(1);
              }}
              onSortChange={(s) => {
                setCustomerSort(s);
                setCustomerPage(1);
              }}
              onPageChange={setCustomerPage}
              onRetry={() => loadCustomers()}
              onResetFilters={() => {
                setCustomerQuery('');
                setCustomerStatusFilter('all');
                setCustomerSort('id_asc');
                setCustomerPage(1);
              }}
              onToggleStatus={handleToggleCustomerStatus}
              onDeleteCustomer={(cust) => setConfirmCustomerDelete(cust)}
              onRestoreCustomer={handleRestoreCustomer}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesTab
              messages={messages}
              pagination={messagesPagination}
              loading={messagesLoading}
              error={messagesError}
              query={messageQuery}
              sort={messageSort}
              canDelete={hasPermission(admin.permissions, 'messages:delete')}
              onQueryChange={(q) => {
                setMessageQuery(q);
                setMessagePage(1);
              }}
              onSortChange={(s) => {
                setMessageSort(s);
                setMessagePage(1);
              }}
              onPageChange={setMessagePage}
              onRetry={() => loadMessages()}
              onResetFilters={() => {
                setMessageQuery('');
                setMessageSort('newest');
                setMessagePage(1);
              }}
              onDeleteMessage={(m) => setConfirmMessageDelete(m)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              currentAdmin={admin}
              teamAdmins={teamAdmins}
              teamLoading={teamLoading}
              profileForm={profileForm}
              profileBusy={profileBusy}
              onProfileChange={setProfileForm}
              onUpdateProfile={handleUpdateProfile}
              newAdminForm={newAdminForm}
              createBusy={createAdminBusy}
              onNewAdminChange={setNewAdminForm}
              onCreateAdmin={handleCreateAdminAccount}
              onUpdateAdminAccess={handleUpdateAdminAccess}
            />
          )}
        </main>
      </div>

      <AddProductModal
        open={showAddProductModal}
        form={newProd}
        submitting={modalBusy}
        apiError={modalError}
        onChange={setNewProd}
        onFileChange={setNewProdImage}
        onClose={() => setShowAddProductModal(false)}
        onSubmit={handleCreateProduct}
      />

      <AddVariantModal
        open={showAddVariantModal}
        products={products}
        form={newVar}
        submitting={modalBusy}
        apiError={modalError}
        onChange={setNewVar}
        onClose={() => setShowAddVariantModal(false)}
        onSubmit={handleAddVariant}
      />

      <EditVariantModal
        variant={editingVariant}
        form={editForm}
        submitting={modalBusy}
        apiError={modalError}
        onChange={setEditForm}
        onClose={() => setEditingVariant(null)}
        onSubmit={handleSaveVariantEdit}
      />

      <ConfirmDialog
        open={Boolean(confirmVariantDelete)}
        title="Remove SKU variant?"
        description={`Remove the "${confirmVariantDelete?.color ?? ''}" variant from "${confirmVariantDelete?.name ?? ''}"?`}
        confirmLabel="Remove Variant"
        tone="danger"
        loading={deletingBusy}
        onConfirm={executeDeleteVariant}
        onCancel={() => setConfirmVariantDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmCustomerDelete)}
        title="Delete customer account?"
        description={`Permanently delete customer "${confirmCustomerDelete?.name ?? ''}" (${confirmCustomerDelete?.email ?? ''})? This cannot be undone.`}
        confirmLabel="Delete Customer"
        tone="danger"
        loading={deletingBusy}
        onConfirm={executeDeleteCustomer}
        onCancel={() => setConfirmCustomerDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmMessageDelete)}
        title="Dismiss support message?"
        description={`Delete support message "${confirmMessageDelete?.subject ?? ''}" from ${confirmMessageDelete?.senderName ?? ''}?`}
        confirmLabel="Delete Message"
        tone="danger"
        loading={deletingBusy}
        onConfirm={executeDeleteMessage}
        onCancel={() => setConfirmMessageDelete(null)}
      />
    </div>
  );
}
