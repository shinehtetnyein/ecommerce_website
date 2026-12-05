import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Lock, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CheckoutSteps, EmptyState, OrderSummary } from '../components/States';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatPrice, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../lib/api';
import { Order, PaymentMethod } from '../types';

const STEPS = ['Customer', 'Shipping', 'Delivery', 'Payment', 'Confirmation'];

export function CheckoutPage() {
  const { user, cart, refreshCart, addToast } = useStore();
  const [step, setStep] = useState(1);

  // Form states
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express' | 'pickup'>(
    cart.deliveryMethod || 'standard'
  );
  const [promoCode, setPromoCode] = useState(cart.appliedPromo?.code || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash On Delivery');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const idempotencyKey = useMemo(
    () => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  // Pre-fill signed-in user info & default address
  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
      if (!phone && user.phone) setPhone(user.phone);
      const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
      if (def && !address) {
        setAddress(def.address);
        setCity(def.city);
        setRegion(def.region);
        setPostalCode(def.postalCode);
        if (!phone) setPhone(def.phone);
      }
    }
  }, [user, customerName, customerEmail, phone, address]);

  const handleDeliverySelect = async (next: 'standard' | 'express' | 'pickup') => {
    setDeliveryMethod(next);
    await refreshCart(next, promoCode);
  };

  const handleApplyPromo = async () => {
    await refreshCart(deliveryMethod, promoCode);
  };

  const validateAndAdvance = (nextStep: number) => {
    setErrorMsg('');
    if (step === 1) {
      if (!customerName.trim() || !customerEmail.trim() || !phone.trim()) {
        setErrorMsg('Please fill in your full name, email address, and phone number.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
    }
    if (step === 2) {
      if (!address.trim() || !city.trim() || !region.trim()) {
        setErrorMsg('Please complete your street address, city, and state/region.');
        return;
      }
    }
    setStep(nextStep);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          phone,
          address,
          city,
          region,
          postalCode,
          deliveryMethod,
          paymentMethod,
          promoCode: cart.appliedPromo?.code || promoCode,
          idempotencyKey,
        }),
      });
      setConfirmedOrder(res.order);
      setStep(5);
      await refreshCart('standard', '');
      addToast(`Order ${res.order.order_id} submitted`, 'success');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete checkout'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0 && !confirmedOrder) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Your bag is empty"
          description="Add a laptop to your bag before starting checkout."
          actionLabel="Explore Laptops"
          actionTo="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            {user
              ? `Signed in as ${user.email}`
              : 'Guest checkout enabled · Server-verified pricing and stock'}
          </p>
        </div>
        {!user && step < 5 && (
          <Link
            to="/account"
            className="text-xs font-semibold text-[#6366F1] hover:underline"
          >
            Have an account? Sign in →
          </Link>
        )}
      </div>

      <CheckoutSteps currentStep={step} steps={STEPS} />

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]"
        >
          {errorMsg}
        </div>
      )}

      {step === 5 && confirmedOrder ? (
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#111827]/8 bg-white p-6 sm:p-10">
          <div className="flex items-start gap-4 border-b border-[#111827]/8 pb-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#111827] text-white">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-[#6366F1]">
                Order #{confirmedOrder.order_id}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#111827]">
                Order Received — {ORDER_STATUS_LABELS[confirmedOrder.order_status]}
              </h2>
              <p className="mt-1 text-sm text-[#6B7280]">
                Payment Status:{' '}
                <span className="font-semibold text-[#111827]">
                  {PAYMENT_STATUS_LABELS[confirmedOrder.paymentStatus]}
                </span>{' '}
                ({confirmedOrder.payment})
              </p>
            </div>
          </div>

          {confirmedOrder.payment === 'Bank Transfer' && (
            <div className="mt-6 rounded-xl border border-[#111827]/10 bg-[#F9FAFB] p-4 text-xs text-[#6B7280]">
              <p className="font-semibold text-[#111827]">
                Bank Transfer Instructions
              </p>
              <p className="mt-1">
                Reference <span className="font-mono font-semibold text-[#111827]">{confirmedOrder.order_id}</span> when transferring {formatPrice(confirmedOrder.totalAmount)}. Your order will move to Confirmed once our finance team verifies receipt.
              </p>
            </div>
          )}

          {confirmedOrder.payment === 'Card Verification' && (
            <div className="mt-6 rounded-xl border border-[#111827]/10 bg-[#F9FAFB] p-4 text-xs text-[#6B7280]">
              <p className="font-semibold text-[#111827]">
                Card Verification Pending
              </p>
              <p className="mt-1">
                Your order is queued under <span className="font-semibold text-[#111827]">Pending Card Verification</span>. No charge is finalized until verified by our backend settlement team.
              </p>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-6 border-b border-[#111827]/8 pb-6 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Customer &amp; Delivery
              </h3>
              <p className="mt-2 text-sm font-medium text-[#111827]">
                {confirmedOrder.customerName}
              </p>
              <p className="text-xs text-[#6B7280]">{confirmedOrder.customerEmail}</p>
              <p className="text-xs text-[#6B7280]">{confirmedOrder.phone_number}</p>
              <p className="mt-2 text-xs text-[#6B7280]">
                {confirmedOrder.address}, {confirmedOrder.city},{' '}
                {confirmedOrder.region} {confirmedOrder.postalCode}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Totals
              </h3>
              <dl className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Subtotal</dt>
                  <dd className="font-mono tabular-nums">{formatPrice(confirmedOrder.subtotal)}</dd>
                </div>
                {confirmedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-[#6366F1]">
                    <dt>Discount</dt>
                    <dd className="font-mono tabular-nums">-{formatPrice(confirmedOrder.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Shipping ({confirmedOrder.deliveryMethod})</dt>
                  <dd className="font-mono tabular-nums">
                    {confirmedOrder.shippingCost === 0
                      ? 'Free'
                      : formatPrice(confirmedOrder.shippingCost)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6B7280]">Tax</dt>
                  <dd className="font-mono tabular-nums">{formatPrice(confirmedOrder.taxAmount)}</dd>
                </div>
                <div className="flex justify-between border-t border-[#111827]/8 pt-2 text-sm font-semibold text-[#111827]">
                  <dt>Total</dt>
                  <dd className="font-mono tabular-nums">{formatPrice(confirmedOrder.totalAmount)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Purchased Items
            </h3>
            <div className="mt-3 divide-y divide-[#111827]/8">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-14 w-16 rounded-lg bg-[#F9FAFB] object-contain p-1"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#111827]">
                      {item.productName}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {item.color} · Qty {item.qty}
                    </p>
                  </div>
                  <p className="font-mono text-sm tabular-nums text-[#111827]">
                    {formatPrice(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={`/orders/track?orderId=${encodeURIComponent(confirmedOrder.order_id)}&email=${encodeURIComponent(confirmedOrder.customerEmail)}`}
              className="rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
            >
              Track Order
            </Link>
            <Link
              to="/shop"
              className="rounded-lg border border-[#111827]/15 bg-white px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#111827]/8 bg-white p-6 sm:p-8">
              {/* Step 1: Customer Information */}
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[#111827]">
                    1. Customer Information
                  </h2>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (415) 555-0142"
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => validateAndAdvance(2)}
                      className="rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
                    >
                      Continue to Shipping
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Shipping Information */}
              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[#111827]">
                    2. Shipping Information
                  </h2>

                  {user && user.addresses.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[#6B7280]">
                        Saved Addresses
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {user.addresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setAddress(addr.address);
                              setCity(addr.city);
                              setRegion(addr.region);
                              setPostalCode(addr.postalCode);
                              setPhone(addr.phone);
                            }}
                            className="rounded-xl border border-[#111827]/12 bg-[#F9FAFB] p-3 text-left text-xs hover:border-[#111827]"
                          >
                            <p className="font-semibold text-[#111827]">{addr.label}</p>
                            <p className="text-[#6B7280]">
                              {addr.address}, {addr.city}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="742 Evergreen Terrace, Suite 4B"
                      className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="San Francisco"
                        className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                        State / Region
                      </label>
                      <input
                        type="text"
                        required
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        placeholder="California"
                        className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="94107"
                        className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="rounded-lg border border-[#111827]/15 px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => validateAndAdvance(3)}
                      className="rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
                    >
                      Continue to Delivery
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Delivery Method */}
              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[#111827]">
                    3. Delivery Method
                  </h2>
                  <div className="space-y-3">
                    {[
                      {
                        id: 'standard' as const,
                        title: 'Standard Ground Delivery',
                        desc: '3–5 business days · Insured signature delivery',
                        cost: cart.subtotal >= 1000 ? 'Free' : '$15',
                      },
                      {
                        id: 'express' as const,
                        title: 'Express Air Courier',
                        desc: '1–2 business days · Priority studio dispatch',
                        cost: '$29',
                      },
                      {
                        id: 'pickup' as const,
                        title: 'Flagship Studio Pickup',
                        desc: 'Ready within 24 hours · Bring photo ID',
                        cost: 'Free',
                      },
                    ].map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-colors ${
                          deliveryMethod === opt.id
                            ? 'border-[#111827] bg-[#F9FAFB]'
                            : 'border-[#111827]/10 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="deliveryMethod"
                            checked={deliveryMethod === opt.id}
                            onChange={() => handleDeliverySelect(opt.id)}
                            className="mt-1"
                          />
                          <div>
                            <p className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                              <Truck className="h-4 w-4 text-[#6B7280]" />
                              {opt.title}
                            </p>
                            <p className="text-xs text-[#6B7280]">{opt.desc}</p>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[#111827]">
                          {opt.cost}
                        </span>
                      </label>
                    ))}
                  </div>

                  <div className="pt-2">
                    <label className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                      Promo Code (Optional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="STUDIO10 or WELCOME50"
                        className="flex-1 rounded-lg border border-[#111827]/12 px-3 py-2 font-mono text-xs uppercase focus:border-[#6366F1] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="rounded-lg border border-[#111827]/15 px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
                      >
                        Apply
                      </button>
                    </div>
                    {cart.promoError && (
                      <p className="mt-1 text-xs text-[#DC2626]">{cart.promoError}</p>
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="rounded-lg border border-[#111827]/15 px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => validateAndAdvance(4)}
                      className="rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
                    >
                      Continue to Payment
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Payment */}
              {step === 4 && (
                <form onSubmit={handlePlaceOrder} className="space-y-4">
                  <h2 className="font-display text-lg font-semibold text-[#111827]">
                    4. Payment Method
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Select a supported payment workflow. Orders enter Pending verification until payment confirmation is recorded by the backend.
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        id: 'Cash On Delivery' as PaymentMethod,
                        title: 'Cash On Delivery',
                        desc: 'Pay in person upon courier arrival and hardware inspection.',
                      },
                      {
                        id: 'Bank Transfer' as PaymentMethod,
                        title: 'Bank Transfer',
                        desc: 'Receive invoice reference to settle via direct wire or mobile banking.',
                      },
                      {
                        id: 'Card Verification' as PaymentMethod,
                        title: 'Card Verification Request',
                        desc: 'Submits your order for manual card authorization verification (no instant simulated charge).',
                      },
                    ].map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                          paymentMethod === opt.id
                            ? 'border-[#111827] bg-[#F9FAFB]'
                            : 'border-[#111827]/10 bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === opt.id}
                          onChange={() => setPaymentMethod(opt.id)}
                          className="mt-1"
                        />
                        <div>
                          <p className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                            <CreditCard className="h-4 w-4 text-[#6B7280]" />
                            {opt.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6B7280]">{opt.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 rounded-xl bg-[#F9FAFB] px-4 py-3 text-xs text-[#6B7280]">
                    <Lock className="h-4 w-4 text-[#111827]" />
                    Totals and variant availability are verified on the server at submission.
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="rounded-lg border border-[#111827]/15 px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
                    >
                      {submitting
                        ? 'Submitting Order...'
                        : `Place Order (${formatPrice(cart.totalAmount)})`}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <OrderSummary cart={cart} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
