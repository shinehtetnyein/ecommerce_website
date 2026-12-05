import React from 'react';
import { AlertCircle, Check, PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, formatPrice, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../lib/api';
import { CartSummary, Order } from '../types';

export function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse overflow-hidden rounded-xl border border-[#111827]/8 bg-white"
        >
          <div className="aspect-[4/3] w-full bg-[#F3F4F6]" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-24 rounded bg-[#F3F4F6]" />
            <div className="h-5 w-48 rounded bg-[#E5E7EB]" />
            <div className="h-4 w-20 rounded bg-[#F3F4F6]" />
          </div>
        </div>
      ))}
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#6B7280] shadow-xs">
        <PackageOpen className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6B7280]">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          onClick={onAction}
          className="mt-6 inline-flex items-center rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#DC2626]/20 bg-[#FEF2F2] px-6 py-12 text-center">
      <AlertCircle className="mb-3 h-6 w-6 text-[#DC2626]" />
      <h3 className="font-display text-base font-semibold text-[#111827]">
        Something went wrong
      </h3>
      <p className="mt-1 max-w-md text-sm text-[#6B7280]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-lg bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937]"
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
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                isCurrent
                  ? 'border-[#111827] bg-[#111827] text-white'
                  : isComplete
                    ? 'border-[#6366F1]/30 bg-[#F9FAFB] text-[#111827]'
                    : 'border-[#111827]/8 bg-white text-[#6B7280]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-mono tabular-nums ${
                  isCurrent
                    ? 'bg-white text-[#111827]'
                    : isComplete
                      ? 'bg-[#6366F1] text-white'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                }`}
              >
                {isComplete ? <Check className="h-3 w-3" /> : stepNum}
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
    <div className="rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-6">
      <h3 className="font-display text-base font-semibold text-[#111827]">
        Order Summary
      </h3>
      {!compact && cart.items.length > 0 && (
        <ul className="mt-4 divide-y divide-[#111827]/8">
          {cart.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-3">
              <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-white p-1">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#111827]">
                  {item.name}
                </p>
                <p className="text-xs text-[#6B7280]">
                  {item.color} · Qty {item.qty}
                </p>
              </div>
              <p className="font-mono text-sm font-medium tabular-nums text-[#111827]">
                {formatPrice(item.lineTotal)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-4 space-y-2.5 border-t border-[#111827]/8 pt-4 text-sm">
        <div className="flex items-center justify-between text-[#6B7280]">
          <dt>Subtotal</dt>
          <dd className="font-mono tabular-nums text-[#111827]">
            {formatPrice(cart.subtotal)}
          </dd>
        </div>
        {cart.discountAmount > 0 && (
          <div className="flex items-center justify-between text-[#6366F1]">
            <dt>Promo ({cart.appliedPromo?.code})</dt>
            <dd className="font-mono tabular-nums">
              -{formatPrice(cart.discountAmount)}
            </dd>
          </div>
        )}
        <div className="flex items-center justify-between text-[#6B7280]">
          <dt>Shipping ({cart.deliveryMethod})</dt>
          <dd className="font-mono tabular-nums text-[#111827]">
            {cart.shippingCost === 0 ? 'Free' : formatPrice(cart.shippingCost)}
          </dd>
        </div>
        <div className="flex items-center justify-between text-[#6B7280]">
          <dt>Estimated Tax (5%)</dt>
          <dd className="font-mono tabular-nums text-[#111827]">
            {formatPrice(cart.taxAmount)}
          </dd>
        </div>
        <div className="flex items-center justify-between border-t border-[#111827]/8 pt-3 text-base font-semibold text-[#111827]">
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
    <div className="rounded-2xl border border-[#111827]/8 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#111827]/8 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#6B7280]">
            <span className="font-mono font-semibold text-[#111827]">
              {order.order_id}
            </span>
            <span aria-hidden="true">·</span>
            <span>Placed {formatDate(order.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{order.payment}</span>
          </div>
          <p className="mt-1 text-sm font-medium text-[#111827]">
            Status: {ORDER_STATUS_LABELS[order.order_status] || order.order_status} ·{' '}
            <span className="text-[#6B7280]">
              Payment: {PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus}
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-base font-semibold tabular-nums text-[#111827]">
            {formatPrice(order.totalAmount)}
          </p>
          {onCancel &&
            (order.order_status === 'pending' || order.order_status === 'confirmed') && (
              <button
                type="button"
                onClick={() => onCancel(order.order_id)}
                className="mt-1 text-xs font-medium text-[#DC2626] hover:underline"
              >
                Cancel Order
              </button>
            )}
        </div>
      </div>

      {/* Stepper */}
      {!isCancelled ? (
        <div className="mt-4 grid grid-cols-5 gap-2">
          {TRACKING_STEPS.map((step, i) => {
            const reached = i <= activeIndex;
            return (
              <div key={step} className="space-y-1.5">
                <div
                  className={`h-1.5 w-full rounded-full ${
                    reached ? 'bg-[#6366F1]' : 'bg-[#F3F4F6]'
                  }`}
                />
                <p
                  className={`text-[11px] font-medium capitalize ${
                    reached ? 'text-[#111827]' : 'text-[#6B7280]'
                  }`}
                >
                  {step}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-xs font-medium text-[#DC2626]">
          This order was cancelled and inventory has been restored.
        </p>
      )}

      {/* Items */}
      <div className="mt-5 divide-y divide-[#111827]/6">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 py-3">
            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F9FAFB] p-1.5">
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <Link
                to={`/product/${item.product_id}`}
                className="text-sm font-medium text-[#111827] hover:text-[#6366F1]"
              >
                {item.productName}
              </Link>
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
  );
}
