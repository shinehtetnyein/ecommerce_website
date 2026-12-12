import { Link } from 'react-router-dom';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../../constants';
import type { Order } from '../../../types';
import { formatDate, formatPrice } from '../../../utils/format';

const TRACKING_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function OrderCard({
  order,
  onCancel,
}: {
  order: Order;
  onCancel?: (orderId: string) => void;
}) {
  const isCancelled = order.order_status === 'cancelled';
  const activeIndex = TRACKING_STEPS.indexOf(order.order_status);

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-mono font-semibold text-[var(--text-main)]">
              {order.order_id}
            </span>
            <span aria-hidden="true">·</span>
            <span>Placed {formatDate(order.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{order.payment}</span>
          </div>
          <p className="mt-1 text-sm font-medium text-[var(--text-main)]">
            Status: {ORDER_STATUS_LABELS[order.order_status] || order.order_status} ·{' '}
            <span className="text-[var(--text-muted)]">
              Payment: {PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-base font-semibold tabular-nums text-[var(--text-main)]">
            {formatPrice(order.totalAmount)}
          </p>
          {onCancel &&
            (order.order_status === 'pending' || order.order_status === 'confirmed') && (
              <button
                type="button"
                onClick={() => onCancel(order.order_id)}
                className="mt-1 text-xs font-medium text-[var(--danger-text)] hover:underline"
              >
                Cancel Order
              </button>
            )}
        </div>
      </div>

      {!isCancelled ? (
        <div className="mt-4 grid grid-cols-5 gap-2">
          {TRACKING_STEPS.map((step, i) => {
            const reached = i <= activeIndex;
            return (
              <div key={step} className="space-y-1.5">
                <div
                  className={`h-1.5 w-full rounded-full ${
                    reached ? 'bg-[#4F46E5]' : 'bg-[var(--bg-muted)]'
                  }`}
                />
                <p
                  className={`text-[11px] font-medium capitalize ${
                    reached ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {step}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-xs font-medium text-[var(--danger-text)]">
          This order was cancelled and inventory has been restored.
        </p>
      )}

      <div className="mt-5 divide-y divide-[var(--border-subtle)]">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 py-3">
            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-subtle)] p-1.5">
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              {item.product_id ? (
                <Link
                  to={`/product/${item.product_id}`}
                  className="text-sm font-medium text-[var(--text-main)] hover:text-[var(--accent-text)]"
                >
                  {item.productName}
                </Link>
              ) : (
                <span className="text-sm font-medium text-[var(--text-main)]">
                  {item.productName}
                </span>
              )}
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
  );
}
