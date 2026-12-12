import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckoutSteps } from '../components/CheckoutSteps';
import { EmptyState } from '../../../components/common/EmptyState';
import { OrderSummary } from '../components/OrderSummary';
import { useStore } from '../../../hooks/useStore';
import { ConfirmationView } from '../components/ConfirmationView';
import { CustomerStep } from '../components/CustomerStep';
import { DeliveryStep } from '../components/DeliveryStep';
import { PaymentStep } from '../components/PaymentStep';
import { ShippingStep } from '../components/ShippingStep';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { DeliveryMethod, Order, PaymentMethod } from '../../../types';

const STEPS = ['Customer', 'Shipping', 'Delivery', 'Payment', 'Confirmation'];

export function CheckoutPage() {
  useDocumentTitle('Checkout');
  const { user, cart, refreshCart, addToast } = useStore();
  const [step, setStep] = useState(1);

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(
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

  const handleDeliverySelect = async (next: DeliveryMethod) => {
    setDeliveryMethod(next);
    await refreshCart(next, promoCode);
  };

  const handleApplyPromo = async () => {
    await refreshCart(deliveryMethod, promoCode);
  };

  const validateAndAdvance = (nextStep: number) => {
    setErrorMsg('');
    setStep(nextStep);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Please sign in or create an account to place an order.');
      return;
    }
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
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete checkout');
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
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">Checkout</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {user
              ? `Signed in as ${user.email}`
              : 'Registered account required · Server-verified pricing and stock'}
          </p>
        </div>
        {!user && step < 5 && (
          <Link to="/account" className="text-xs font-semibold text-[var(--accent-text)] hover:underline">
            Sign in or create an account →
          </Link>
        )}
      </div>

      <CheckoutSteps currentStep={step} steps={STEPS} />

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]"
        >
          {errorMsg}
        </div>
      )}

      {step === 5 && confirmedOrder ? (
        <ConfirmationView order={confirmedOrder} />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
              {step === 1 && (
                <CustomerStep
                  customerName={customerName}
                  customerEmail={customerEmail}
                  phone={phone}
                  onNameChange={setCustomerName}
                  onEmailChange={setCustomerEmail}
                  onPhoneChange={setPhone}
                  onNext={() => validateAndAdvance(2)}
                />
              )}

              {step === 2 && (
                <ShippingStep
                  savedAddresses={user?.addresses || []}
                  address={address}
                  city={city}
                  region={region}
                  postalCode={postalCode}
                  onSelectSavedAddress={(addr) => {
                    setAddress(addr.address);
                    setCity(addr.city);
                    setRegion(addr.region);
                    setPostalCode(addr.postalCode);
                    setPhone(addr.phone);
                  }}
                  onAddressChange={setAddress}
                  onCityChange={setCity}
                  onRegionChange={setRegion}
                  onPostalCodeChange={setPostalCode}
                  onBack={() => setStep(1)}
                  onNext={() => validateAndAdvance(3)}
                />
              )}

              {step === 3 && (
                <DeliveryStep
                  deliveryMethod={deliveryMethod}
                  subtotal={cart.subtotal}
                  promoCode={promoCode}
                  promoError={cart.promoError}
                  onSelectDelivery={handleDeliverySelect}
                  onPromoChange={setPromoCode}
                  onApplyPromo={handleApplyPromo}
                  onBack={() => setStep(2)}
                  onNext={() => validateAndAdvance(4)}
                />
              )}

              {step === 4 && (
                <PaymentStep
                  paymentMethod={paymentMethod}
                  totalAmount={cart.totalAmount}
                  submitting={submitting}
                  onSelectPayment={setPaymentMethod}
                  onBack={() => setStep(3)}
                  onSubmit={handlePlaceOrder}
                />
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
