import { useState } from 'react';
import { ArrowRight, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CartItem } from '../components/CartItem';
import { EmptyState } from '../components/States';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/api';

export function CartPage() {
  const { cart, refreshCart } = useStore();
  const [promoInput, setPromoInput] = useState(cart.appliedPromo?.code || '');
  const [delivery, setDelivery] = useState<'standard' | 'express' | 'pickup'>(
    cart.deliveryMethod
  );

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await refreshCart(delivery, promoInput);
  };

  const handleDeliveryChange = async (
    next: 'standard' | 'express' | 'pickup'
  ) => {
    setDelivery(next);
    await refreshCart(next, promoInput);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#111827]/8 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
          Shopping Bag
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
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
            <div className="divide-y divide-[#111827]/8 rounded-2xl border border-[#111827]/8 bg-white px-6">
              {cart.items.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
            </div>

            <div className="mt-6">
              <Link
                to="/shop"
                className="text-sm font-medium text-[#111827] hover:text-[#6366F1]"
              >
                ← Continue Shopping
              </Link>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="space-y-6 rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-6">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                Order Summary
              </h2>

              {/* Delivery Estimate */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Shipping Estimate
                </label>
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
                          ? 'border-[#111827] bg-white font-semibold text-[#111827]'
                          : 'border-[#111827]/8 bg-white/60 text-[#6B7280]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="deliveryEstimate"
                          checked={delivery === opt.id}
                          onChange={() => handleDeliveryChange(opt.id)}
                          className="text-[#111827]"
                        />
                        {opt.label}
                      </span>
                      <span className="font-mono">{opt.price}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Promo Code */}
              <form onSubmit={handleApplyPromo}>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                  <Tag className="h-3.5 w-3.5" />
                  Promo Code (Try STUDIO10 or WELCOME50)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter code"
                    className="flex-1 rounded-lg border border-[#111827]/12 bg-white px-3 py-2 font-mono text-xs uppercase text-[#111827] focus:border-[#6366F1] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-[#111827]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
                  >
                    Apply
                  </button>
                </div>
                {cart.promoError && (
                  <p className="mt-1.5 text-xs text-[#DC2626]">{cart.promoError}</p>
                )}
                {cart.appliedPromo && (
                  <p className="mt-1.5 text-xs text-[#16A34A]">
                    Applied {cart.appliedPromo.code}: {cart.appliedPromo.label}
                  </p>
                )}
              </form>

              <dl className="space-y-2.5 border-t border-[#111827]/8 pt-4 text-sm">
                <div className="flex justify-between text-[#6B7280]">
                  <dt>Subtotal</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {formatPrice(cart.subtotal)}
                  </dd>
                </div>
                {cart.productSavings > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <dt>Catalog Savings</dt>
                    <dd className="font-mono tabular-nums">
                      -{formatPrice(cart.productSavings)}
                    </dd>
                  </div>
                )}
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-[#6366F1]">
                    <dt>Promo Discount</dt>
                    <dd className="font-mono tabular-nums">
                      -{formatPrice(cart.discountAmount)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between text-[#6B7280]">
                  <dt>Shipping</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {cart.shippingCost === 0
                      ? 'Free'
                      : formatPrice(cart.shippingCost)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#6B7280]">
                  <dt>Estimated Tax (5%)</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {formatPrice(cart.taxAmount)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#111827]/8 pt-3 text-base font-semibold text-[#111827]">
                  <dt>Total</dt>
                  <dd className="font-mono tabular-nums">
                    {formatPrice(cart.totalAmount)}
                  </dd>
                </div>
              </dl>

              <Link
                to="/checkout"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
