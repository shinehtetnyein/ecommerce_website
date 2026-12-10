import React from 'react';
import { AlertCircle, Check, PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatPrice, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../lib/api';
import { CartSummary, Order } from '../types';

export function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading products"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <div className="aspect-[4/3] w-full bg-[var(--bg-muted)]" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-24 rounded bg-[var(--bg-muted)]" />
            <div className="h-5 w-48 rounded bg-[var(--border-subtle)]" />
            <div className="h-4 w-20 rounded bg-[var(--bg-muted)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading laptop details" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 h-4 w-64 animate-pulse rounded bg-[var(--bg-muted)]" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="animate-pulse space-y-4 lg:col-span-7">
          <div className="aspect-[4/3] w-full rounded-2xl bg-[var(--bg-muted)]" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl bg-[var(--bg-muted)]" />
            ))}
          </div>
        </div>
        <div className="animate-pulse space-y-5 lg:col-span-5">
          <div className="h-3 w-28 rounded bg-[var(--bg-muted)]" />
          <div className="h-9 w-3/4 rounded bg-[var(--border-subtle)]" />
          <div className="h-7 w-32 rounded bg-[var(--bg-muted)]" />
          <div className="h-20 w-full rounded-xl bg-[var(--bg-muted)]" />
          <div className="h-12 w-full rounded-xl bg-[var(--border-subtle)]" />
        </div>
      </div>
    </div>
  );
}

export function OrderListSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading orders" className="space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-2">
              <div className="h-3.5 w-44 rounded bg-[var(--bg-muted)]" />
              <div className="h-4 w-56 rounded bg-[var(--border-subtle)]" />
            </div>
            <div className="h-5 w-20 rounded bg-[var(--bg-muted)]" />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {Array.from({ length: 5 }).map((__, i) => (
              <div key={i} className="h-2 rounded-full bg-[var(--bg-muted)]" />
            ))}
          </div>
          <div className="mt-5 h-14 w-full rounded-xl bg-[var(--bg-muted)]" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 5,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div
      role="status"
      aria-label="Loading table data"
      className="animate-pulse overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="mb-4 grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, c) => (
          <div key={c} className="h-3.5 rounded bg-[var(--border-subtle)]" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid gap-3 border-t border-[var(--border-subtle)] pt-3"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, c) => (
              <div key={c} className="h-4 rounded bg-[var(--bg-muted)]" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <div role="status" aria-label="Loading admin workspace" className="min-h-screen bg-[var(--bg-subtle)] lg:flex">
      <div className="hidden w-[260px] shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:block">
        <div className="mb-6 h-10 w-40 animate-pulse rounded-xl bg-[var(--bg-muted)]" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 animate-pulse rounded-xl bg-[var(--bg-muted)]" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-6 lg:p-8">
        <div className="mb-6 h-12 w-64 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[var(--bg-surface)]" />
          ))}
        </div>
        <TableSkeleton rows={5} columns={5} />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] shadow-xs">
        <PackageOpen className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[var(--text-main)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-muted)]">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center rounded-lg bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)]"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex items-center rounded-lg bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-6 py-12 text-center"
    >
      <AlertCircle className="mb-3 h-6 w-6 text-[var(--danger-text)]" aria-hidden="true" />
      <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
        Something went wrong
      </h3>
      <p className="mt-1 max-w-md text-sm text-[var(--text-muted)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-lg bg-[var(--brand-solid)] px-4 py-2 text-sm font-medium text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export function CheckoutSteps({
  currentStep,
  steps,
}: {
  currentStep: number;
  steps: string[];
}) {
  return (
    <nav aria-label="Checkout progress" className="mb-8">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {steps.map((label, index) => {
          const stepNum = index + 1;
          const isComplete = stepNum < currentStep;
          const isCurrent = stepNum === currentStep;
          return (
            <li
              key={label}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                isCurrent
                  ? 'border-[var(--brand-solid)] bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                  : isComplete
                    ? 'border-[#6366F1]/40 bg-[var(--bg-subtle)] text-[var(--text-main)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-mono tabular-nums ${
                  isCurrent
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)]'
                    : isComplete
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-[var(--bg-muted)] text-[var(--text-muted)]'
                }`}
              >
                {isComplete ? <Check className="h-3 w-3" aria-hidden="true" /> : stepNum}
              </span>
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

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
