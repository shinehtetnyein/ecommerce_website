import type { CartSummary } from '../../../types';
import { formatPrice } from '../../../utils/format';

export function OrderSummary({
  cart,
  compact = false,
}: {
  cart: CartSummary;
  compact?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6">
      <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
        Order Summary
      </h3>
      {!compact && cart.items.length > 0 && (
        <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
          {cart.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-surface)] p-1">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--text-main)]">
                  {item.name}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {item.color} · Qty {item.qty}
                </p>
              </div>
              <p className="font-mono text-sm font-medium tabular-nums text-[var(--text-main)]">
                {formatPrice(item.lineTotal)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm">
        <div className="flex items-center justify-between text-[var(--text-muted)]">
          <dt>Subtotal</dt>
          <dd className="font-mono tabular-nums text-[var(--text-main)]">
            {formatPrice(cart.subtotal)}
          </dd>
        </div>
        {cart.discountAmount > 0 && (
          <div className="flex items-center justify-between text-[var(--accent-text)]">
            <dt>Promo ({cart.appliedPromo?.code})</dt>
            <dd className="font-mono tabular-nums">
              -{formatPrice(cart.discountAmount)}
            </dd>
          </div>
        )}
        <div className="flex items-center justify-between text-[var(--text-muted)]">
          <dt>Shipping ({cart.deliveryMethod})</dt>
          <dd className="font-mono tabular-nums text-[var(--text-main)]">
            {cart.shippingCost === 0 ? 'Free' : formatPrice(cart.shippingCost)}
          </dd>
        </div>
        <div className="flex items-center justify-between text-[var(--text-muted)]">
          <dt>Estimated Tax (5%)</dt>
          <dd className="font-mono tabular-nums text-[var(--text-main)]">
            {formatPrice(cart.taxAmount)}
          </dd>
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-semibold text-[var(--text-main)]">
          <dt>Total</dt>
          <dd className="font-mono tabular-nums">{formatPrice(cart.totalAmount)}</dd>
        </div>
      </dl>
    </div>
  );
}
