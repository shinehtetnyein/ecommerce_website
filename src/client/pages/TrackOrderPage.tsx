import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ErrorState, OrderCard } from '../components/States';
import { apiRequest } from '../lib/api';
import { Order } from '../types';

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || 'ORD-1003');
  const [email, setEmail] = useState(searchParams.get('email') || 'alex@example.com');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupOrder(orderId, email);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-[#111827]/8 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
          Track Your Order
        </h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">
          Enter your order reference and email address to view live fulfillment and payment status.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-6 sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <label className="mb-1 block text-xs font-medium text-[#6B7280]">
            Order Number
          </label>
          <input
            type="text"
            required
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="ORD-1003"
            className="w-full rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#6366F1] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="mb-1 block text-xs font-medium text-[#6B7280]">
            Order Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
            className="w-full rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
          />
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            Track
          </button>
        </div>
      </form>

      <div className="mt-8">
        {loading ? (
          <div className="h-44 animate-pulse rounded-2xl bg-[#F3F4F6]" />
        ) : error ? (
          <ErrorState message={error} />
        ) : order ? (
          <OrderCard order={order} />
        ) : null}
      </div>
    </div>
  );
}
