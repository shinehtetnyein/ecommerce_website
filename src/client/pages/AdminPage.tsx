import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Box,
  CheckCircle2,
  Inbox,
  Layers,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  apiRequest,
  formatDate,
  formatPrice,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../lib/api';
import { AdminUser, Order, OrderStatus, PaymentStatus, Product } from '../types';

type AdminTab = 'overview' | 'orders' | 'products' | 'customers' | 'messages' | 'settings';

interface DashboardData {
  kpis: {
    users: number;
    pendingOrders: number;
    totalOrders: number;
    totalRevenue: number;
    messages: number;
    totalStock: number;
    productsCount: number;
  };
  daySeries: Array<{ label: string; revenue: number; orders: number }>;
  recentOrders: Order[];
}

interface AdminVariantRow {
  pd_id: number;
  product_id: number;
  name: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  imageUrl: string;
  color: string;
  hex: string;
  stock_qty: number;
}

interface AdminCustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpent: number;
  createdAt: string;
}

interface SupportMessageRow {
  id: number;
  user: number | null;
  senderName: string;
  senderEmail: string;
  subject: string;
  msg: string;
  createdAt: string;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  'pay_on_delivery',
  'awaiting_transfer',
  'pending_verification',
  'verified',
];

export function AdminPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginEmail, setLoginEmail] = useState('shine@gmail.com');
  const [loginPassword, setLoginPassword] = useState('123');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  // Data states
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [variants, setVariants] = useState<AdminVariantRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productQuery, setProductQuery] = useState('');
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [messages, setMessages] = useState<SupportMessageRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddVariantModal, setShowAddVariantModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState<AdminVariantRow | null>(null);

  // Add product form state
  const [newProd, setNewProd] = useState({
    name: '',
    category: 'Ultrabooks',
    brand: 'Dell',
    color: 'Platinum Silver',
    hex: '#D1D5DB',
    price: '',
    originalPrice: '',
    stock_qty: '10',
    description: '',
    processor: 'Intel Core Ultra 7 155H',
    memory: '16GB LPDDR5x',
    storage: '1TB NVMe SSD',
    display: '14.5" 3.2K OLED 120Hz',
    graphics: 'Intel Arc Graphics',
    weight: '1.68 kg',
  });
  const [newProdImage, setNewProdImage] = useState<File | null>(null);

  // Add variant form state
  const [newVar, setNewVar] = useState({
    product_id: '',
    color: '',
    hex: '#111827',
    stock_qty: '5',
  });

  // Edit variant state
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    brand: '',
    price: '',
    color: '',
    hex: '#111827',
    stock_qty: '',
  });

  // Settings forms
  const [profileForm, setProfileForm] = useState({ name: '', email: '', password: '' });
  const [newAdminForm, setNewAdminForm] = useState({ name: '', email: '', password: '' });

  const flashNotice = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setNotice({ text, tone });
    setTimeout(() => setNotice(null), 3500);
  }, []);

  const checkAdminSession = useCallback(async () => {
    setAuthChecking(true);
    try {
      const data = await apiRequest<{ admin: AdminUser | null }>('/api/admin/me');
      setAdmin(data.admin);
      if (data.admin) {
        setProfileForm({ name: data.admin.name, email: data.admin.email, password: '' });
      }
    } catch {
      setAdmin(null);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    checkAdminSession();
  }, [checkAdminSession]);

  const loadAllAdminData = useCallback(
    async (statusFilter = orderStatusFilter, q = productQuery) => {
      setLoadingData(true);
      try {
        const [dashRes, ordRes, prodRes, custRes, msgRes] = await Promise.all([
          apiRequest<DashboardData>('/api/admin/dashboard'),
          apiRequest<{ orders: Order[] }>(
            `/api/admin/orders?status=${encodeURIComponent(statusFilter)}`
          ),
          apiRequest<{ variants: AdminVariantRow[]; products: Product[] }>(
            `/api/admin/products?q=${encodeURIComponent(q)}`
          ),
          apiRequest<{ customers: AdminCustomerRow[] }>('/api/admin/customers'),
          apiRequest<{ messages: SupportMessageRow[] }>('/api/admin/messages'),
        ]);
        setDashboard(dashRes);
        setOrders(ordRes.orders);
        setVariants(prodRes.variants);
        setProducts(prodRes.products);
        setCustomers(custRes.customers);
        setMessages(msgRes.messages);
        if (prodRes.products.length > 0 && !newVar.product_id) {
          setNewVar((prev) => ({ ...prev, product_id: String(prodRes.products[0].id) }));
        }
      } catch (err) {
        flashNotice(
          err instanceof Error ? err.message : 'Unable to load admin records.',
          'err'
        );
      } finally {
        setLoadingData(false);
      }
    },
    [flashNotice, newVar.product_id, orderStatusFilter, productQuery]
  );

  useEffect(() => {
    if (admin) {
      loadAllAdminData();
    }
  }, [admin, loadAllAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await apiRequest<{ admin: AdminUser }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setAdmin(res.admin);
      setProfileForm({ name: res.admin.name, email: res.admin.email, password: '' });
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' });
    setAdmin(null);
  };

  const handleUpdateOrder = async (
    orderId: string,
    payload: { order_status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/admin/orders/${orderId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? res.order : o)));
      const dashRes = await apiRequest<DashboardData>('/api/admin/dashboard');
      setDashboard(dashRes);
      flashNotice(`Order ${orderId} updated.`);
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Update failed.', 'err');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(newProd).forEach(([k, v]) => fd.append(k, v));
      if (newProdImage) fd.append('img_name', newProdImage);

      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: fd,
      });
      setShowAddProductModal(false);
      setNewProd({
        name: '',
        category: 'Ultrabooks',
        brand: 'Dell',
        color: 'Platinum Silver',
        hex: '#D1D5DB',
        price: '',
        originalPrice: '',
        stock_qty: '10',
        description: '',
        processor: 'Intel Core Ultra 7 155H',
        memory: '16GB LPDDR5x',
        storage: '1TB NVMe SSD',
        display: '14.5" 3.2K OLED 120Hz',
        graphics: 'Intel Arc Graphics',
        weight: '1.68 kg',
      });
      setNewProdImage(null);
      flashNotice('New product created and published to storefront.');
      loadAllAdminData();
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Failed to create product.', 'err');
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVar.product_id) return;
    try {
      await apiRequest(`/api/admin/products/${newVar.product_id}/variants`, {
        method: 'POST',
        body: JSON.stringify({
          color: newVar.color,
          hex: newVar.hex,
          stock_qty: Number(newVar.stock_qty),
        }),
      });
      setShowAddVariantModal(false);
      setNewVar((prev) => ({ ...prev, color: '', stock_qty: '5' }));
      flashNotice('Color variant added.');
      loadAllAdminData();
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Failed to add variant.', 'err');
    }
  };

  const openEditVariant = (row: AdminVariantRow) => {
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
  };

  const handleSaveVariantEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVariant) return;
    try {
      await apiRequest(
        `/api/admin/products/${editingVariant.product_id}/variants/${editingVariant.pd_id}`,
        {
          method: 'PUT',
          body: JSON.stringify(editForm),
        }
      );
      setEditingVariant(null);
      flashNotice('Product variant updated.');
      loadAllAdminData();
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Failed to save changes.', 'err');
    }
  };

  const handleDeleteVariant = async (pid: number, pdId: number) => {
    try {
      await apiRequest(`/api/admin/products/${pid}/variants/${pdId}`, {
        method: 'DELETE',
      });
      flashNotice('Variant removed.');
      loadAllAdminData();
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  };

  const handleDeleteCustomer = async (id: number) => {
    try {
      await apiRequest(`/api/admin/customers/${id}`, { method: 'DELETE' });
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      flashNotice('Customer record deleted.');
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Delete failed.', 'err');
    }
  };

  const handleDeleteMessage = async (id: number) => {
    try {
      await apiRequest(`/api/admin/messages/${id}`, { method: 'DELETE' });
      setMessages((prev) => prev.filter((m) => m.id !== id));
      flashNotice('Message archived.');
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Failed to delete message.', 'err');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ admin: AdminUser }>('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setAdmin(res.admin);
      setProfileForm((prev) => ({ ...prev, password: '' }));
      flashNotice('Operator profile updated.');
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Failed to update profile.', 'err');
    }
  };

  const handleCreateAdminAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/accounts', {
        method: 'POST',
        body: JSON.stringify(newAdminForm),
      });
      setNewAdminForm({ name: '', email: '', password: '' });
      flashNotice('New admin operator created.');
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Failed to add operator.', 'err');
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB]">
        <p className="text-sm text-[#6B7280]">Verifying admin session...</p>
      </div>
    );
  }

  // Unauthenticated Sign-In Screen
  if (!admin) {
    return (
      <div className="flex min-h-screen flex-col justify-center bg-[#F9FAFB] px-4 py-12">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#111827]/10 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-bold text-[#111827]">
              Vanguard Atelier
            </span>
            <span className="text-xs font-medium text-[#6B7280]">Operations Console</span>
          </div>

          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#111827]">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-sm text-[#6B7280]">
            Manage hardware inventory, fulfillment queues, and customer support.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Operator Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#111827]/12 bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none focus:border-[#6366F1]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#111827]/12 bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none focus:border-[#6366F1]"
              />
            </div>
            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-xl bg-[#111827] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1F2937] disabled:opacity-50"
            >
              {loginLoading ? 'Signing In...' : 'Enter Operations Console'}
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-[#F9FAFB] p-3.5 text-xs text-[#6B7280]">
            Demo admin credentials: <span className="font-mono text-[#111827]">shine@gmail.com</span> ·{' '}
            <span className="font-mono text-[#111827]">123</span>
          </div>

          <div className="mt-5 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111827]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'orders',
      label: 'Orders & Sales',
      icon: <Package className="h-4 w-4" />,
      badge: dashboard?.kpis.pendingOrders,
    },
    { id: 'products', label: 'Inventory', icon: <Layers className="h-4 w-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="h-4 w-4" /> },
    {
      id: 'messages',
      label: 'Messages',
      icon: <Inbox className="h-4 w-4" />,
      badge: messages.length,
    },
    { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const maxDayRevenue = Math.max(
    1,
    ...(dashboard?.daySeries.map((d) => d.revenue) || [1])
  );

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] lg:flex">
      {/* Desktop Left Sidebar (260px) */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-[#111827]/8 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[#111827]/8 px-6">
          <Link to="/" className="font-display text-base font-bold tracking-tight text-[#111827]">
            Vanguard Atelier
          </Link>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6366F1]">
            Admin
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Admin sections">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-white/80' : 'text-[#6366F1]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#111827]/8 p-4 space-y-3">
          <div className="px-2">
            <p className="text-sm font-semibold text-[#111827]">{admin.name}</p>
            <p className="truncate text-xs text-[#6B7280]">{admin.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 rounded-lg border border-[#111827]/12 px-3 py-2 text-center text-xs font-medium text-[#111827] hover:bg-[#F9FAFB]"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#111827]/12 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#111827]/8 pb-4">
              <span className="font-display text-base font-bold">Vanguard Admin</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-[#6B7280]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    activeTab === item.id
                      ? 'bg-[#111827] text-white'
                      : 'text-[#6B7280] hover:bg-[#F9FAFB]'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#111827]/12 py-2.5 text-sm font-medium text-[#DC2626]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#111827]/8 bg-white/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg p-2 text-[#111827] hover:bg-[#F3F4F6] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold capitalize text-[#111827]">
              {activeTab === 'overview'
                ? 'Operations Overview'
                : activeTab === 'orders'
                  ? 'Orders & Fulfillment'
                  : activeTab === 'products'
                    ? 'Catalog & Stock Inventory'
                    : activeTab === 'customers'
                      ? 'Registered Customers'
                      : activeTab === 'messages'
                        ? 'Support Inbox'
                        : 'Admin Settings'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAddVariantModal(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Variant
            </button>
            <button
              type="button"
              onClick={() => setShowAddProductModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1F2937]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Product
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">
          {notice && (
            <div
              className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                notice.tone === 'err'
                  ? 'border-[#DC2626]/20 bg-[#FEF2F2] text-[#DC2626]'
                  : 'border-[#6366F1]/25 bg-white text-[#111827]'
              }`}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#6366F1]" />
                {notice.text}
              </span>
              <button type="button" onClick={() => setNotice(null)}>
                <X className="h-4 w-4 text-[#6B7280]" />
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && dashboard && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Total Revenue',
                    value: formatPrice(dashboard.kpis.totalRevenue),
                    sub: `${dashboard.kpis.totalOrders} total orders`,
                  },
                  {
                    label: 'Pending Queue',
                    value: String(dashboard.kpis.pendingOrders),
                    sub: 'Awaiting dispatch or review',
                  },
                  {
                    label: 'Units in Stock',
                    value: String(dashboard.kpis.totalStock),
                    sub: `Across ${dashboard.kpis.productsCount} laptop models`,
                  },
                  {
                    label: 'Registered Customers',
                    value: String(dashboard.kpis.users),
                    sub: `${dashboard.kpis.messages} support inquiries`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-[#111827]/8 bg-white p-5"
                  >
                    <p className="text-xs font-medium text-[#6B7280]">{kpi.label}</p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#111827]">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* 7-Day Revenue Trend + Recent Orders */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="rounded-2xl border border-[#111827]/8 bg-white p-6 xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#111827]">
                        7-Day Revenue Trend
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        Non-cancelled storefront orders
                      </p>
                    </div>
                    <Box className="h-4 w-4 text-[#6366F1]" />
                  </div>

                  <div className="mt-6 flex h-44 items-end gap-3 border-b border-[#111827]/8 pb-2">
                    {dashboard.daySeries.map((day) => {
                      const heightPct = Math.max(
                        6,
                        Math.round((day.revenue / maxDayRevenue) * 100)
                      );
                      return (
                        <div
                          key={day.label}
                          className="group flex flex-1 flex-col items-center gap-2"
                        >
                          <div className="relative flex h-36 w-full items-end justify-center">
                            <div
                              style={{ height: `${heightPct}%` }}
                              title={`${day.label}: ${formatPrice(day.revenue)} (${day.orders} orders)`}
                              className={`w-full max-w-[32px] rounded-t-md transition-colors ${
                                day.revenue > 0
                                  ? 'bg-[#6366F1] group-hover:bg-[#111827]'
                                  : 'bg-[#F3F4F6]'
                              }`}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-[#6B7280]">
                            {day.label.split(' ')[1]}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>7-day cumulative</span>
                    <span className="font-mono font-semibold tabular-nums text-[#111827]">
                      {formatPrice(
                        dashboard.daySeries.reduce((sum, d) => sum + d.revenue, 0)
                      )}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#111827]/8 bg-white p-6 xl:col-span-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#111827]">
                      Recent Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-[#6366F1] hover:underline"
                    >
                      Manage all orders
                    </button>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#111827]/8 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                          <th className="py-2.5 pr-4">Order</th>
                          <th className="py-2.5 pr-4">Customer</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 pr-4">Payment</th>
                          <th className="py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#111827]/6">
                        {dashboard.recentOrders.map((ord) => (
                          <tr key={ord.order_id} className="hover:bg-[#F9FAFB]">
                            <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#111827]">
                              {ord.order_id}
                            </td>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-[#111827]">{ord.customerName}</p>
                              <p className="text-xs text-[#6B7280]">{ord.city}</p>
                            </td>
                            <td className="py-3 pr-4 text-xs font-medium capitalize text-[#111827]">
                              {ORDER_STATUS_LABELS[ord.order_status] || ord.order_status}
                            </td>
                            <td className="py-3 pr-4 text-xs text-[#6B7280]">
                              {PAYMENT_STATUS_LABELS[ord.paymentStatus] || ord.paymentStatus}
                            </td>
                            <td className="py-3 text-right font-mono text-sm font-semibold tabular-nums text-[#111827]">
                              {formatPrice(ord.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#111827]/8 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {['all', ...ORDER_STATUS_OPTIONS].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setOrderStatusFilter(st);
                        loadAllAdminData(st, productQuery);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                        orderStatusFilter === st
                          ? 'bg-[#111827] text-white'
                          : 'bg-[#F9FAFB] text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-xs tabular-nums text-[#6B7280]">
                  {orders.length} order(s)
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#111827]/8 bg-white">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#111827]/8 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      <th className="px-5 py-3.5">Order ID</th>
                      <th className="px-5 py-3.5">Customer &amp; Destination</th>
                      <th className="px-5 py-3.5">Items</th>
                      <th className="px-5 py-3.5">Total</th>
                      <th className="px-5 py-3.5">Fulfillment Status</th>
                      <th className="px-5 py-3.5">Payment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111827]/6">
                    {orders.map((ord) => (
                      <tr key={ord.order_id} className="align-top hover:bg-[#F9FAFB]/70">
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-semibold text-[#111827]">
                            {ord.order_id}
                          </p>
                          <p className="mt-1 text-xs text-[#6B7280]">
                            {formatDate(ord.createdAt)}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#111827]">{ord.customerName}</p>
                          <p className="text-xs text-[#6B7280]">{ord.customerEmail}</p>
                          <p className="mt-0.5 text-xs text-[#6B7280]">
                            {ord.city}, {ord.region} · {ord.deliveryMethod}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs text-[#111827]">
                          {ord.items.map((it) => (
                            <div key={it.id} className="mb-1">
                              {it.productName} ({it.color}) × {it.qty}
                            </div>
                          ))}
                        </td>
                        <td className="px-5 py-4 font-mono text-sm font-semibold tabular-nums text-[#111827]">
                          {formatPrice(ord.totalAmount)}
                          <p className="mt-0.5 font-sans text-[11px] font-normal text-[#6B7280]">
                            {ord.payment}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            aria-label={`Order status for ${ord.order_id}`}
                            value={ord.order_status}
                            onChange={(e) =>
                              handleUpdateOrder(ord.order_id, {
                                order_status: e.target.value as OrderStatus,
                              })
                            }
                            className="rounded-lg border border-[#111827]/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827]"
                          >
                            {ORDER_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {ORDER_STATUS_LABELS[opt]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            aria-label={`Payment status for ${ord.order_id}`}
                            value={ord.paymentStatus}
                            onChange={(e) =>
                              handleUpdateOrder(ord.order_id, {
                                paymentStatus: e.target.value as PaymentStatus,
                              })
                            }
                            className="rounded-lg border border-[#111827]/12 bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827]"
                          >
                            {PAYMENT_STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {PAYMENT_STATUS_LABELS[opt]}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INVENTORY / PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#111827]/8 bg-white p-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadAllAdminData(orderStatusFilter, productQuery);
                  }}
                  className="flex flex-1 items-center gap-2 max-w-md"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                    <input
                      type="text"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder="Search laptop model, category, color..."
                      className="w-full rounded-xl border border-[#111827]/12 bg-[#F9FAFB] py-2 pl-9 pr-3 text-sm text-[#111827] outline-none focus:border-[#6366F1]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl border border-[#111827]/12 px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                  >
                    Filter
                  </button>
                </form>

                <span className="font-mono text-xs tabular-nums text-[#6B7280]">
                  {variants.length} active SKU variant(s)
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#111827]/8 bg-white">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#111827]/8 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      <th className="px-5 py-3.5">Product</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Finish / Variant</th>
                      <th className="px-5 py-3.5">Price</th>
                      <th className="px-5 py-3.5">Stock</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111827]/6">
                    {variants.map((row) => (
                      <tr key={row.pd_id} className="hover:bg-[#F9FAFB]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-[#F9FAFB] p-1">
                              <img
                                src={row.imageUrl}
                                alt={row.name}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div>
                              <p className="font-medium text-[#111827]">{row.name}</p>
                              <p className="text-xs text-[#6B7280]">{row.brand}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#6B7280]">
                          {row.category}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-2 text-xs font-medium text-[#111827]">
                            <span
                              className="h-3 w-3 rounded-full border border-[#111827]/15"
                              style={{ backgroundColor: row.hex }}
                            />
                            {row.color}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-sm font-semibold tabular-nums text-[#111827]">
                          {formatPrice(row.price)}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-sm tabular-nums">
                          <span
                            className={
                              row.stock_qty <= 3 ? 'font-semibold text-[#DC2626]' : 'text-[#111827]'
                            }
                          >
                            {row.stock_qty}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditVariant(row)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#111827]/12 px-2.5 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6]"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteVariant(row.product_id, row.pd_id)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626]/20 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              <Trash2 className="h-3 w-3" />
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CUSTOMERS TAB */}
          {activeTab === 'customers' && (
            <div className="overflow-x-auto rounded-2xl border border-[#111827]/8 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#111827]/8 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Phone</th>
                    <th className="px-5 py-3.5">Orders</th>
                    <th className="px-5 py-3.5">Lifetime Spend</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#111827]/6">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#111827]">{c.name}</p>
                        <p className="text-xs text-[#6B7280]">{c.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#6B7280]">{c.phone}</td>
                      <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-[#111827]">
                        {c.ordersCount}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm font-semibold tabular-nums text-[#111827]">
                        {formatPrice(c.totalSpent)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#6B7280]">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(c.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DC2626]/20 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* MESSAGES TAB */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="rounded-2xl border border-[#111827]/8 bg-white p-10 text-center text-sm text-[#6B7280]">
                  Support inbox is clear.
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[#111827]/8 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#111827]">
                          {m.subject}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          {m.senderName} · {m.senderEmail} · {formatDate(m.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMessage(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#111827]/12 px-2.5 py-1.5 text-xs font-medium text-[#6B7280] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Dismiss
                      </button>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#1F2937]">
                      {m.msg}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleUpdateProfile}
                className="rounded-2xl border border-[#111827]/8 bg-white p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#6366F1]" />
                  <h2 className="font-display text-base font-semibold text-[#111827]">
                    Operator Profile
                  </h2>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, name: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Email</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, email: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">
                    New Password (leave blank to keep current)
                  </label>
                  <input
                    type="password"
                    value={profileForm.password}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, password: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1F2937]"
                >
                  Save Profile
                </button>
              </form>

              <form
                onSubmit={handleCreateAdminAccount}
                className="rounded-2xl border border-[#111827]/8 bg-white p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-[#6366F1]" />
                  <h2 className="font-display text-base font-semibold text-[#111827]">
                    Create Admin Operator
                  </h2>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newAdminForm.name}
                    onChange={(e) =>
                      setNewAdminForm({ ...newAdminForm, name: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">
                    Operator Email
                  </label>
                  <input
                    type="email"
                    required
                    value={newAdminForm.email}
                    onChange={(e) =>
                      setNewAdminForm({ ...newAdminForm, email: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">
                    Temporary Password
                  </label>
                  <input
                    type="password"
                    required
                    value={newAdminForm.password}
                    onChange={(e) =>
                      setNewAdminForm({ ...newAdminForm, password: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3.5 py-2.5 text-sm outline-none focus:border-[#6366F1]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#111827] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1F2937]"
                >
                  Provision Operator
                </button>
              </form>
            </div>
          )}

          {loadingData && (
            <p className="mt-4 text-xs text-[#6B7280]">Refreshing live data...</p>
          )}
        </main>
      </div>

      {/* ADD PRODUCT MODAL */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#111827]/8 pb-4">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Publish New Laptop
              </h2>
              <button
                type="button"
                onClick={() => setShowAddProductModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B7280]">Product Name</label>
                <input
                  type="text"
                  required
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  placeholder="e.g. Dell XPS 16 9640"
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Category</label>
                <select
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                >
                  <option value="Ultrabooks">Ultrabooks</option>
                  <option value="Gaming">Gaming</option>
                  <option value="Business">Business</option>
                  <option value="Everyday">Everyday</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Brand</label>
                <input
                  type="text"
                  required
                  value={newProd.brand}
                  onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Price ($)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">
                  Compare-at Price ($, optional)
                </label>
                <input
                  type="number"
                  value={newProd.originalPrice}
                  onChange={(e) => setNewProd({ ...newProd, originalPrice: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Initial Finish</label>
                <input
                  type="text"
                  required
                  value={newProd.color}
                  onChange={(e) => setNewProd({ ...newProd, color: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Swatch Hex</label>
                  <input
                    type="color"
                    value={newProd.hex}
                    onChange={(e) => setNewProd({ ...newProd, hex: e.target.value })}
                    className="mt-1 h-9 w-full rounded-lg border border-[#111827]/12 p-0.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newProd.stock_qty}
                    onChange={(e) => setNewProd({ ...newProd, stock_qty: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Processor</label>
                <input
                  type="text"
                  value={newProd.processor}
                  onChange={(e) => setNewProd({ ...newProd, processor: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Memory</label>
                <input
                  type="text"
                  value={newProd.memory}
                  onChange={(e) => setNewProd({ ...newProd, memory: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B7280]">Description</label>
                <textarea
                  rows={2}
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B7280]">
                  Product Photography (optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setNewProdImage(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-xs text-[#6B7280]"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="rounded-xl border border-[#111827]/12 px-4 py-2 text-sm font-medium text-[#111827]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#111827] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1F2937]"
                >
                  Publish Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD VARIANT MODAL */}
      {showAddVariantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#111827]/8 pb-4">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Add Finish Variant
              </h2>
              <button
                type="button"
                onClick={() => setShowAddVariantModal(false)}
                className="rounded-lg p-1.5 text-[#6B7280]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddVariant} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Laptop Model</label>
                <select
                  value={newVar.product_id}
                  onChange={(e) => setNewVar({ ...newVar, product_id: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Color Name</label>
                <input
                  type="text"
                  required
                  value={newVar.color}
                  onChange={(e) => setNewVar({ ...newVar, color: e.target.value })}
                  placeholder="e.g. Graphite Matte"
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Swatch Hex</label>
                  <input
                    type="color"
                    value={newVar.hex}
                    onChange={(e) => setNewVar({ ...newVar, hex: e.target.value })}
                    className="mt-1 h-9 w-full rounded-lg border border-[#111827]/12 p-0.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newVar.stock_qty}
                    onChange={(e) => setNewVar({ ...newVar, stock_qty: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddVariantModal(false)}
                  className="rounded-xl border border-[#111827]/12 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#111827] px-5 py-2 text-sm font-semibold text-white"
                >
                  Add Variant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT VARIANT MODAL */}
      {editingVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#111827]/8 pb-4">
              <h2 className="font-display text-lg font-bold text-[#111827]">
                Edit SKU Variant
              </h2>
              <button
                type="button"
                onClick={() => setEditingVariant(null)}
                className="rounded-lg p-1.5 text-[#6B7280]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVariantEdit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#6B7280]">Product Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Category</label>
                  <input
                    type="text"
                    required
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Price ($)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-[#6B7280]">Color</label>
                  <input
                    type="text"
                    required
                    value={editForm.color}
                    onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B7280]">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editForm.stock_qty}
                    onChange={(e) => setEditForm({ ...editForm, stock_qty: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#111827]/12 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingVariant(null)}
                  className="rounded-xl border border-[#111827]/12 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#111827] px-5 py-2 text-sm font-semibold text-white"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
