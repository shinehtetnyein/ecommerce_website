import { useCallback, useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Shield, Trash2, User as UserIcon } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProductGrid } from '../components/ProductGrid';
import { EmptyState, OrderCard } from '../components/States';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { Order } from '../types';

type AccountTab = 'orders' | 'wishlist' | 'addresses' | 'profile' | 'security';

export function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as AccountTab) || 'orders';
  const [tab, setTab] = useState<AccountTab>(initialTab);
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

  // Auth form states
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('alex@example.com');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard states
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Profile form
  const [profName, setProfName] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [profPhone, setProfPhone] = useState('');

  // Address form
  const [addrLabel, setAddrLabel] = useState('');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrRegion, setAddrRegion] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  // Password form
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  useEffect(() => {
    const qTab = searchParams.get('tab') as AccountTab | null;
    if (qTab) setTab(qTab);
  }, [searchParams]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await apiRequest<{ orders: Order[] }>('/api/orders');
      setOrders(res.orders);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    if (user) {
      setProfName(user.name);
      setProfEmail(user.email);
      setProfPhone(user.phone || '');
    }
  }, [user, loadOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist(), loadOrders()]);
      addToast('Signed in successfully', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Sign in failed', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          password_confirmation: regConfirm,
        }),
      });
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist(), loadOrders()]);
      addToast('Account created', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Registration failed', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await apiRequest(`/api/orders/${orderId}/cancel`, { method: 'POST' });
      await loadOrders();
      addToast(`Order ${orderId} cancelled`, 'info');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profName, email: profEmail, phone: profPhone }),
      });
      await refreshAuth();
      addToast('Profile updated', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          recipient: addrRecipient,
          phone: addrPhone,
          address: addrStreet,
          city: addrCity,
          region: addrRegion,
          postalCode: addrPostal,
          isDefault: true,
        }),
      });
      await refreshAuth();
      setAddrLabel('');
      setAddrRecipient('');
      setAddrPhone('');
      setAddrStreet('');
      setAddrCity('');
      setAddrRegion('');
      setAddrPostal('');
      addToast('Address saved', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiRequest(`/api/account/addresses/${id}`, { method: 'DELETE' });
      await refreshAuth();
      addToast('Address removed', 'info');
    } catch {
      addToast('Unable to remove address', 'error');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/account/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      addToast('Password updated', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Password update failed', 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="h-48 animate-pulse rounded-2xl bg-[#F3F4F6]" />
      </div>
    );
  }

  // Guest Account View
  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#111827]/8 bg-white p-6 sm:p-8">
              <div className="mb-6 flex gap-1 rounded-xl bg-[#F3F4F6] p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    authMode === 'login'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    authMode === 'register'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authMode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <h1 className="font-display text-xl font-bold text-[#111827]">
                    Welcome back
                  </h1>
                  <p className="text-xs text-[#6B7280]">
                    Demo customer: <span className="font-mono">alex@example.com</span> / <span className="font-mono">123456</span>
                  </p>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full rounded-lg bg-[#111827] py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
                  >
                    {authBusy ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <h1 className="font-display text-xl font-bold text-[#111827]">
                    Create your account
                  </h1>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Password (min 6 characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full rounded-lg bg-[#111827] py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
                  >
                    {authBusy ? 'Creating account...' : 'Create Account'}
                  </button>
                </form>
              )}

              <div className="mt-6 border-t border-[#111827]/8 pt-4 text-center">
                <Link
                  to="/orders/track"
                  className="text-xs font-medium text-[#6366F1] hover:underline"
                >
                  Checked out as a guest? Track an order →
                </Link>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#111827]">
                Guest Wishlist ({wishlistProducts.length})
              </h2>
              <Link to="/shop" className="text-xs font-semibold text-[#6366F1] hover:underline">
                Browse Catalog
              </Link>
            </div>
            {wishlistProducts.length === 0 ? (
              <EmptyState
                title="No saved items yet"
                description="Tap the heart icon on any laptop to save it here while browsing."
                actionLabel="Explore Laptops"
                actionTo="/shop"
              />
            ) : (
              <ProductGrid products={wishlistProducts} columns={2} />
            )}

            {orders.length > 0 && (
              <div className="pt-4">
                <h2 className="mb-4 font-display text-xl font-bold text-[#111827]">
                  Your Session Orders
                </h2>
                <div className="space-y-4">
                  {orders.map((order) => (
                    <OrderCard
                      key={order.order_id}
                      order={order}
                      onCancel={handleCancelOrder}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Signed-in Customer Dashboard
  const navTabs: Array<{ id: AccountTab; label: string; icon: React.ReactNode }> = [
    { id: 'orders', label: 'Orders & Tracking', icon: <Package className="h-4 w-4" /> },
    { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: <UserIcon className="h-4 w-4" /> },
    { id: 'addresses', label: 'Saved Addresses', icon: <MapPin className="h-4 w-4" /> },
    { id: 'profile', label: 'Profile Details', icon: <UserIcon className="h-4 w-4" /> },
    { id: 'security', label: 'Password', icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111827]/8 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
            {user.name}
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={logoutUser}
          className="inline-flex items-center gap-2 rounded-lg border border-[#111827]/12 bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="space-y-1 rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-2">
            {navTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSearchParams({ tab: item.id });
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:bg-white hover:text-[#111827]'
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
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#111827]">
                Order History &amp; Tracking
              </h2>
              {ordersLoading ? (
                <div className="h-40 animate-pulse rounded-2xl bg-[#F3F4F6]" />
              ) : orders.length === 0 ? (
                <EmptyState
                  title="No orders placed yet"
                  description="When you place an order, you can follow every fulfillment stage here."
                  actionLabel="Browse Laptops"
                  actionTo="/shop"
                />
              ) : (
                orders.map((order) => (
                  <OrderCard
                    key={order.order_id}
                    order={order}
                    onCancel={handleCancelOrder}
                  />
                ))
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div>
              <h2 className="mb-4 font-display text-xl font-bold text-[#111827]">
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
            <div className="space-y-6">
              <h2 className="font-display text-xl font-bold text-[#111827]">
                Saved Shipping Addresses
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {user.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#111827]/8 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <p className="font-display text-sm font-semibold text-[#111827]">
                          {addr.label}
                        </p>
                        {addr.isDefault && (
                          <span className="text-xs font-medium text-[#6366F1]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-[#111827]">{addr.recipient}</p>
                      <p className="text-xs text-[#6B7280]">{addr.address}</p>
                      <p className="text-xs text-[#6B7280]">
                        {addr.city}, {addr.region} {addr.postalCode}
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">{addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleAddAddress}
                className="space-y-4 rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-6"
              >
                <h3 className="font-display text-sm font-semibold text-[#111827]">
                  Add New Address
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Label (e.g., Home, Studio)"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Recipient Name"
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Phone Number"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Street Address"
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="State / Region"
                    value={addrRegion}
                    onChange={(e) => setAddrRegion(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Postal Code"
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value)}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#111827] px-5 py-2 text-sm font-medium text-white hover:bg-[#1F2937]"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleProfileSave}
              className="max-w-lg space-y-4 rounded-2xl border border-[#111827]/8 bg-white p-6"
            >
              <h2 className="font-display text-xl font-bold text-[#111827]">
                Account Information
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={profEmail}
                  onChange={(e) => setProfEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
              >
                Save Changes
              </button>
            </form>
          )}

          {tab === 'security' && (
            <form
              onSubmit={handlePasswordChange}
              className="max-w-lg space-y-4 rounded-2xl border border-[#111827]/8 bg-white p-6"
            >
              <h2 className="font-display text-xl font-bold text-[#111827]">
                Password Management
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  New Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
