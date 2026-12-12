import { useId, useState } from 'react';
import { ArrowRight, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CartItem } from '../components/CartItem';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/AppButton';
import { useStore } from '../../../hooks/useStore';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { formatPrice } from '../../../utils/format';

export function CartPage() {
  useDocumentTitle('Shopping Bag');
  const { user, cart, refreshCart } = useStore();
  const [promoInput, setPromoInput] = useState(cart.appliedPromo?.code || '');
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [delivery, setDelivery] = useState<'standard' | 'express' | 'pickup'>(
    cart.deliveryMethod
  );
  const promoInputId = useId();

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyingPromo(true);
    try {
      await refreshCart(delivery, promoInput);
    } finally {
      setApplyingPromo(false);
    }
  };

  const handleDeliveryChange = async (
    next: 'standard' | 'express' | 'pickup'
  ) => {
    setDelivery(next);
    await refreshCart(next, promoInput);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
          Shopping Bag
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Review your selected configurations before checkout.
        </p>
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Your shopping bag is empty"
            description="Browse our curated Dell Ultrabooks, Alienware gaming rigs, and Latitude workstations."
            actionLabel="Continue Shopping"
            actionTo="/shop"
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6">
              {cart.items.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
            </div>

            <div className="mt-6">
              <Link
                to="/shop"
                className="text-sm font-medium text-[var(--text-main)] hover:text-[var(--accent-text)]"
              >
                ← Continue Shopping
              </Link>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="space-y-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6">
              <h2 className="font-display text-lg font-semibold text-[var(--text-main)]">
                Order Summary
              </h2>

              <fieldset>
                <legend className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Shipping Estimate
                </legend>
                <div className="space-y-2">
                  {[
                    {
                      id: 'standard' as const,
                      label: 'Standard Delivery (3–5 days)',
                      price: cart.subtotal >= 1000 ? 'Free' : '$15',
                    },
                    {
                      id: 'express' as const,
                      label: 'Express Air (1–2 days)',
                      price: '$29',
                    },
                    {
                      id: 'pickup' as const,
                      label: 'Studio Pickup',
                      price: 'Free',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                        delivery === opt.id
                          ? 'border-[var(--brand-solid)] bg-[var(--bg-surface)] font-semibold text-[var(--text-main)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="deliveryEstimate"
                          checked={delivery === opt.id}
                          onChange={() => handleDeliveryChange(opt.id)}
                        />
                        {opt.label}
                      </span>
                      <span className="font-mono">{opt.price}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <form onSubmit={handleApplyPromo}>
                <label
                  htmlFor={promoInputId}
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]"
                >
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  Promo Code (Try STUDIO10 or WELCOME50)
                </label>
                <div className="flex gap-2">
                  <input
                    id={promoInputId}
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter code"
                    className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs uppercase text-[var(--text-main)]"
                  />
                  <Button type="submit" variant="outline" size="sm" loading={applyingPromo}>
                    Apply
                  </Button>
                </div>
                {cart.promoError && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">{cart.promoError}</p>
                )}
                {cart.appliedPromo && (
                  <p className="mt-1.5 text-xs font-medium text-[var(--success-text)]">
                    Applied {cart.appliedPromo.code}: {cart.appliedPromo.label}
                  </p>
                )}
              </form>

              <dl className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm">
                <div className="flex justify-between text-[var(--text-muted)]">
                  <dt>Subtotal</dt>
                  <dd className="font-mono tabular-nums text-[var(--text-main)]">
                    {formatPrice(cart.subtotal)}
                  </dd>
                </div>
                {cart.productSavings > 0 && (
                  <div className="flex justify-between text-[var(--success-text)]">
                    <dt>Catalog Savings</dt>
                    <dd className="font-mono tabular-nums">
                      -{formatPrice(cart.productSavings)}
                    </dd>
                  </div>
                )}
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-[var(--accent-text)]">
                    <dt>Promo Discount</dt>
                    <dd className="font-mono tabular-nums">
                      -{formatPrice(cart.discountAmount)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between text-[var(--text-muted)]">
                  <dt>Shipping</dt>
                  <dd className="font-mono tabular-nums text-[var(--text-main)]">
                    {cart.shippingCost === 0
                      ? 'Free'
                      : formatPrice(cart.shippingCost)}
                  </dd>
                </div>
                <div className="flex justify-between text-[var(--text-muted)]">
                  <dt>Estimated Tax (5%)</dt>
                  <dd className="font-mono tabular-nums text-[var(--text-main)]">
                    {formatPrice(cart.taxAmount)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-semibold text-[var(--text-main)]">
                  <dt>Total</dt>
                  <dd className="font-mono tabular-nums">
                    {formatPrice(cart.totalAmount)}
                  </dd>
                </div>
              </dl>

              {user ? (
                <Link
                  to="/checkout"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-solid)] px-5 py-3 text-sm font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <div className="space-y-2">
                  <Link
                    to="/account"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-solid)] px-5 py-3 text-sm font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)]"
                  >
                    Sign In to Checkout
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <p className="text-center text-xs text-[var(--text-muted)]">
                    Registered account required to place an order.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
