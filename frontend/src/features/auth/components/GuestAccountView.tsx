import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductGrid } from '../../products/components/ProductGrid';
import { EmptyState } from '../../../components/common/EmptyState';
import { OrderCard } from '../../orders/components/OrderCard';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { focusFirstInvalidControl, isValidEmailFormat } from '../../../utils/validation';
import type { Order, Product } from '../../../types';

interface GuestAccountViewProps {
  wishlistProducts: Product[];
  orders: Order[];
  authBusy: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (input: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) => Promise<void>;
  onCancelOrder: (orderId: string) => void;
}

export function GuestAccountView({
  wishlistProducts,
  orders,
  authBusy,
  onLogin,
  onRegister,
  onCancelOrder,
}: GuestAccountViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('alex@example.com');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  const [loginTouched, setLoginTouched] = useState<Record<string, boolean>>({});
  const [loginSubmitted, setLoginSubmitted] = useState(false);
  const [regTouched, setRegTouched] = useState<Record<string, boolean>>({});
  const [regSubmitted, setRegSubmitted] = useState(false);

  const loginFormRef = useRef<HTMLFormElement>(null);
  const registerFormRef = useRef<HTMLFormElement>(null);

  const loginErrors = {
    email: !isValidEmailFormat(loginEmail) ? 'Enter a valid email address.' : '',
    password: loginPassword.length === 0 ? 'Enter your password.' : '',
  };

  const regErrors = {
    name: regName.trim().length < 2 ? 'Enter your full name (at least 2 characters).' : '',
    email: !isValidEmailFormat(regEmail)
      ? 'Enter an email address in the format you@example.com.'
      : '',
    password: regPassword.length < 6 ? 'Password must be at least 6 characters.' : '',
    confirm:
      regConfirm !== regPassword || regConfirm.length === 0
        ? 'Passwords must match.'
        : '',
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginSubmitted(true);
    if (loginErrors.email || loginErrors.password) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(loginFormRef.current));
      return;
    }
    onLogin(loginEmail.trim(), loginPassword);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegSubmitted(true);
    if (regErrors.name || regErrors.email || regErrors.password || regErrors.confirm) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(registerFormRef.current));
      return;
    }
    onRegister({
      name: regName.trim(),
      email: regEmail.trim(),
      password: regPassword,
      password_confirmation: regConfirm,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <div role="tablist" aria-label="Authentication mode" className="mb-6 flex gap-1 rounded-xl bg-[var(--bg-muted)] p-1">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                onClick={() => setAuthMode('login')}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => setAuthMode('register')}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Create Account
              </button>
            </div>

            {authMode === 'login' ? (
              <form ref={loginFormRef} noValidate onSubmit={handleLoginSubmit} className="space-y-4">
                <h1 className="font-display text-xl font-bold text-[var(--text-main)]">
                  Welcome back
                </h1>
                <p className="text-xs text-[var(--text-muted)]">
                  Demo customer: <span className="font-mono">alex@example.com</span> /{' '}
                  <span className="font-mono">123456</span>
                </p>

                <FormField
                  label="Email"
                  required
                  error={loginSubmitted || loginTouched.email ? loginErrors.email : ''}
                >
                  {(props) => (
                    <TextInput
                      {...props}
                      type="email"
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      onBlur={() => setLoginTouched((p) => ({ ...p, email: true }))}
                    />
                  )}
                </FormField>

                <FormField
                  label="Password"
                  required
                  error={loginSubmitted || loginTouched.password ? loginErrors.password : ''}
                >
                  {(props) => (
                    <TextInput
                      {...props}
                      type="password"
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      onBlur={() => setLoginTouched((p) => ({ ...p, password: true }))}
                    />
                  )}
                </FormField>

                <div className="flex justify-end">
                  <Link
                    to="/reset-password"
                    className="text-xs font-medium text-[var(--accent-text)] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button type="submit" fullWidth loading={authBusy}>
                  {authBusy ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            ) : (
              <form ref={registerFormRef} noValidate onSubmit={handleRegisterSubmit} className="space-y-4">
                <h1 className="font-display text-xl font-bold text-[var(--text-main)]">
                  Create your account
                </h1>

                <FormField
                  label="Full Name"
                  required
                  error={regSubmitted || regTouched.name ? regErrors.name : ''}
                >
                  {(props) => (
                    <TextInput
                      {...props}
                      type="text"
                      autoComplete="name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      onBlur={() => setRegTouched((p) => ({ ...p, name: true }))}
                    />
                  )}
                </FormField>

                <FormField
                  label="Email"
                  required
                  error={regSubmitted || regTouched.email ? regErrors.email : ''}
                >
                  {(props) => (
                    <TextInput
                      {...props}
                      type="email"
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      onBlur={() => setRegTouched((p) => ({ ...p, email: true }))}
                    />
                  )}
                </FormField>

                <FormField
                  label="Password"
                  hint="Minimum 6 characters."
                  required
                  error={regSubmitted || regTouched.password ? regErrors.password : ''}
                >
                  {(props) => (
                    <TextInput
                      {...props}
                      type="password"
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      onBlur={() => setRegTouched((p) => ({ ...p, password: true }))}
                    />
                  )}
                </FormField>

                <FormField
                  label="Confirm Password"
                  required
                  error={regSubmitted || regTouched.confirm ? regErrors.confirm : ''}
                >
                  {(props) => (
                    <TextInput
                      {...props}
                      type="password"
                      autoComplete="new-password"
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      onBlur={() => setRegTouched((p) => ({ ...p, confirm: true }))}
                    />
                  )}
                </FormField>

                <Button type="submit" fullWidth loading={authBusy}>
                  {authBusy ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            )}

            <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center">
              <Link
                to="/orders/track"
                className="text-xs font-medium text-[var(--accent-text)] hover:underline"
              >
                Have an order reference? Track an order →
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-main)]">
              Guest Wishlist ({wishlistProducts.length})
            </h2>
            <Link to="/shop" className="text-xs font-semibold text-[var(--accent-text)] hover:underline">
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
              <h2 className="mb-4 font-display text-xl font-bold text-[var(--text-main)]">
                Your Session Orders
              </h2>
              <div className="space-y-4">
                {orders.map((order) => (
                  <OrderCard key={order.order_id} order={order} onCancel={onCancelOrder} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
