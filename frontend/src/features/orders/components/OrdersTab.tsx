import { useId } from 'react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { OrderCard } from './OrderCard';
import { OrderListSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Pagination } from '../../../components/common/Pagination';
import type { Order, PaginationMeta } from '../../../types';

interface OrdersTabProps {
  orders: Order[];
  pagination: PaginationMeta;
  loading: boolean;
  error: string;
  search: string;
  status: string;
  sort: string;
  onSearchChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onSortChange: (val: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onCancelOrder: (orderId: string) => void;
}

export function OrdersTab({
  orders,
  pagination,
  loading,
  error,
  search,
  status,
  sort,
  onSearchChange,
  onStatusChange,
  onSortChange,
  onPageChange,
  onRetry,
  onResetFilters,
  onCancelOrder,
}: OrdersTabProps) {
  const searchId = useId();
  const statusId = useId();
  const sortId = useId();
  const hasFilters = Boolean(search.trim() || status !== 'all' || sort !== 'newest');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold text-[var(--text-main)]">
          Order History &amp; Tracking
        </h2>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {pagination.totalItems} order{pagination.totalItems === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label htmlFor={searchId} className="visually-hidden">
            Search orders by code or laptop name
          </label>
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search order # or laptop..."
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)]"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor={statusId} className="visually-hidden">
            Filter orders by status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)]"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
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
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)]"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="total_desc">Highest Total</option>
            <option value="total_asc">Lowest Total</option>
          </select>
        </div>
      </div>

      {loading ? (
        <OrderListSkeleton count={2} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : orders.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching orders found' : 'No orders placed yet'}
          description={
            hasFilters
              ? 'Try clearing your search or status filter.'
              : 'When you place an order, you can follow every fulfillment stage here.'
          }
          actionLabel={hasFilters ? 'Clear Filters' : 'Browse Laptops'}
          actionTo={hasFilters ? undefined : '/shop'}
          onAction={hasFilters ? onResetFilters : undefined}
        />
      ) : (
        <>
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order.order_id} order={order} onCancel={onCancelOrder} />
            ))}
          </div>
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            perPage={pagination.perPage}
            itemLabel="orders"
            ariaLabel="Account orders pagination"
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
}
