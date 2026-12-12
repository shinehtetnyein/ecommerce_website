import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { OrderCard } from '../components/OrderCard';
import { OrderListSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { focusFirstInvalidControl, isValidEmailFormat } from '../../../utils/validation';
import { Order } from '../../../types';

export function TrackOrderPage() {
  useDocumentTitle('Track Order');
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || 'ORD-1003');
  const [email, setEmail] = useState(searchParams.get('email') || 'alex@example.com');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const lookupOrder = useCallback(async (oid: string, mail: string) => {
    if (!oid.trim() || !mail.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/track?orderId=${encodeURIComponent(oid.trim())}&email=${encodeURIComponent(mail.trim())}`
      );
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (searchParams.get('orderId') && searchParams.get('email')) {
      lookupOrder(searchParams.get('orderId')!, searchParams.get('email')!);
    }
  }, [lookupOrder, searchParams]);

  const rawErrors = {
    orderId: orderId.trim().length < 3 ? 'Enter your order reference (e.g., ORD-1003).' : '',
    email: !isValidEmailFormat(email)
      ? 'Enter the email address used when placing the order.'
      : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (rawErrors.orderId || rawErrors.email) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    lookupOrder(orderId, email);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
          Track Your Order
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Enter your order reference and email address to view live fulfillment and payment status.
        </p>
      </div>

      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6 sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <FormField label="Order Number" required error={getError('orderId')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, orderId: true }))}
                placeholder="ORD-1003"
                className="font-mono uppercase"
              />
            )}
          </FormField>
        </div>
        <div className="sm:col-span-5">
          <FormField label="Order Email" required error={getError('email')}>
            {(props) => (
              <TextInput
                {...props}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                placeholder="alex@example.com"
              />
            )}
          </FormField>
        </div>
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" fullWidth loading={loading}>
            <Search className="h-4 w-4" aria-hidden="true" />
            Track
          </Button>
        </div>
      </form>

      <div className="mt-8">
        {loading ? (
          <OrderListSkeleton count={1} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => lookupOrder(orderId, email)} />
        ) : order ? (
          <OrderCard order={order} />
        ) : null}
      </div>
    </div>
  );
}
