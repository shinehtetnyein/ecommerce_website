import { useId } from 'react';
import { ORDER_STATUS_VALUES, PAYMENT_STATUS_VALUES } from '../../../constants';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { TableSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Pagination } from '../../../components/common/Pagination';
import { formatDate, formatPrice } from '../../../utils/format';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../../constants';
import type { Order, OrderStatus, PaginationMeta, PaymentStatus } from '../../../types';

interface OrdersTabProps {
  orders: Order[];
  pagination: PaginationMeta;
  loading: boolean;
  error: string;
  updatingOrderId: string | null;
  statusFilter: string;
  paymentFilter: string;
  search: string;
  sort: string;
  canUpdate?: boolean;
  onFilterChange: (status: string) => void;
  onPaymentFilterChange: (paymentStatus: string) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onUpdateOrder: (
    orderId: string,
    payload: { order_status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => void;
}

export function OrdersTab({
  orders,
  pagination,
  loading,
  error,
  updatingOrderId,
  statusFilter,
  paymentFilter,
  search,
  sort,
  canUpdate = true,
  onFilterChange,
  onPaymentFilterChange,
  onSearchChange,
  onSortChange,
  onPageChange,
  onRetry,
  onResetFilters,
  onUpdateOrder,
}: OrdersTabProps) {
  const searchId = useId();
  const paymentId = useId();
  const sortId = useId();
  const hasActiveFilters = Boolean(
    search.trim() || statusFilter !== 'all' || paymentFilter !== 'all' || sort !== 'newest'
  );

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {['all', ...ORDER_STATUS_VALUES].map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => onFilterChange(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
            {pagination.totalItems} order(s)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor={searchId} className="visually-hidden">
              Search orders by ID, customer name, email, or product
            </label>
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search order #, customer, email, product..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor={paymentId} className="visually-hidden">
              Filter by payment status
            </label>
            <select
              id={paymentId}
              value={paymentFilter}
              onChange={(e) => onPaymentFilterChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            >
              <option value="all">All Payment Statuses</option>
              {PAYMENT_STATUS_VALUES.map((opt) => (
                <option key={opt} value={opt}>
                  {PAYMENT_STATUS_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label htmlFor={sortId} className="visually-hidden">
              Sort orders
            </label>
            <select
              id={sortId}
              value={sort}
              onChange={(e) => onSortChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="total_desc">Highest Total</option>
              <option value="total_asc">Lowest Total</option>
            </select>
          </div>
        </div>
      </div>

      {loading && orders.length === 0 ? (
        <TableSkeleton rows={6} columns={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders match these filters"
          description="Try clearing the search query or selecting another fulfillment status."
          actionLabel={hasActiveFilters ? 'Reset Order Filters' : undefined}
          onAction={hasActiveFilters ? onResetFilters : undefined}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-sm">
              <caption className="visually-hidden">Orders management table</caption>
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th scope="col" className="px-5 py-3.5">Order ID</th>
                  <th scope="col" className="px-5 py-3.5">Customer &amp; Destination</th>
                  <th scope="col" className="px-5 py-3.5">Items</th>
                  <th scope="col" className="px-5 py-3.5">Total</th>
                  <th scope="col" className="px-5 py-3.5">Fulfillment Status</th>
                  <th scope="col" className="px-5 py-3.5">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {orders.map((ord) => {
                  const busy = updatingOrderId === ord.order_id;
                  return (
                    <tr key={ord.order_id} className="align-top hover:bg-[var(--bg-subtle)]">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-[var(--text-main)]">
                          {ord.order_id}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {formatDate(ord.createdAt)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[var(--text-main)]">{ord.customerName}</p>
                        <p className="text-xs text-[var(--text-muted)]">{ord.customerEmail}</p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {ord.city}, {ord.region} · {ord.deliveryMethod}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[var(--text-main)]">
                        {ord.items.map((it) => (
                          <div key={it.id} className="mb-1">
                            {it.productName} ({it.color}) × {it.qty}
                          </div>
                        ))}
                      </td>
                      <td className="px-5 py-4 font-mono text-sm font-semibold tabular-nums text-[var(--text-main)]">
                        {formatPrice(ord.totalAmount)}
                        <p className="mt-0.5 font-sans text-[11px] font-normal text-[var(--text-muted)]">
                          {ord.payment}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          disabled={busy || !canUpdate}
                          aria-label={`Order status for ${ord.order_id}`}
                          value={ord.order_status}
                          onChange={(e) =>
                            onUpdateOrder(ord.order_id, {
                              order_status: e.target.value as OrderStatus,
                            })
                          }
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] disabled:opacity-50"
                        >
                          {ORDER_STATUS_VALUES.map((opt) => (
                            <option key={opt} value={opt}>
                              {ORDER_STATUS_LABELS[opt]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          disabled={busy || !canUpdate}
                          aria-label={`Payment status for ${ord.order_id}`}
                          value={ord.paymentStatus}
                          onChange={(e) =>
                            onUpdateOrder(ord.order_id, {
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] disabled:opacity-50"
                        >
                          {PAYMENT_STATUS_VALUES.map((opt) => (
                            <option key={opt} value={opt}>
                              {PAYMENT_STATUS_LABELS[opt]}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            perPage={pagination.perPage}
            itemLabel="orders"
            ariaLabel="Admin orders pagination"
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
}
