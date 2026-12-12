import { CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../../../utils/format';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../../constants';
import type { Order } from '../../../types';

export function ConfirmationView({ order }: { order: Order }) {
  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
      <div className="flex items-start gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand-solid)] text-[var(--brand-solid-text)]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="font-mono text-xs font-semibold text-[var(--accent-text)]">
            Order #{order.order_id}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-main)]">
            Order Received — {ORDER_STATUS_LABELS[order.order_status]}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Payment Status:{' '}
            <span className="font-semibold text-[var(--text-main)]">
              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </span>{' '}
            ({order.payment})
          </p>
        </div>
      </div>

      {order.payment === 'Bank Transfer' && (
        <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-muted)]">
          <p className="font-semibold text-[var(--text-main)]">Bank Transfer Instructions</p>
          <p className="mt-1">
            Reference <span className="font-mono font-semibold text-[var(--text-main)]">{order.order_id}</span>{' '}
            when transferring {formatPrice(order.totalAmount)}. Your order will move to Confirmed
            once our finance team verifies receipt.
          </p>
        </div>
      )}

      {order.payment === 'Card Verification' && (
        <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-muted)]">
          <p className="font-semibold text-[var(--text-main)]">Card Verification Pending</p>
          <p className="mt-1">
            Your order is queued under{' '}
            <span className="font-semibold text-[var(--text-main)]">Pending Card Verification</span>. No
            charge is finalized until verified by our backend settlement team.
          </p>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 border-b border-[var(--border-subtle)] pb-6 sm:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Customer &amp; Delivery
          </h3>
          <p className="mt-2 text-sm font-medium text-[var(--text-main)]">{order.customerName}</p>
          <p className="text-xs text-[var(--text-muted)]">{order.customerEmail}</p>
          <p className="text-xs text-[var(--text-muted)]">{order.phone_number}</p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {order.address}, {order.city}, {order.region} {order.postalCode}
          </p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Totals
          </h3>
          <dl className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Subtotal</dt>
              <dd className="font-mono tabular-nums text-[var(--text-main)]">
                {formatPrice(order.subtotal)}
              </dd>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[var(--accent-text)]">
                <dt>Discount</dt>
                <dd className="font-mono tabular-nums">-{formatPrice(order.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Shipping ({order.deliveryMethod})</dt>
              <dd className="font-mono tabular-nums text-[var(--text-main)]">
                {order.shippingCost === 0 ? 'Free' : formatPrice(order.shippingCost)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Tax</dt>
              <dd className="font-mono tabular-nums text-[var(--text-main)]">
                {formatPrice(order.taxAmount)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-sm font-semibold text-[var(--text-main)]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatPrice(order.totalAmount)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Purchased Items
        </h3>
        <div className="mt-3 divide-y divide-[var(--border-subtle)]">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center gap-4 py-3">
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="h-14 w-16 rounded-lg bg-[var(--bg-subtle)] object-contain p-1"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--text-main)]">{item.productName}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {item.color} · Qty {item.qty}
                </p>
              </div>
              <p className="font-mono text-sm tabular-nums text-[var(--text-main)]">
                {formatPrice(item.lineTotal)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to={`/orders/track?orderId=${encodeURIComponent(order.order_id)}&email=${encodeURIComponent(order.customerEmail)}`}
          className="rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
        >
          Track Order
        </Link>
        <Link
          to="/shop"
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
