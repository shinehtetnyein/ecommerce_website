import { useId } from 'react';
import { Ban, CheckCircle2, RotateCcw, Trash2 } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { TableSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Pagination } from '../../../components/common/Pagination';
import { formatDate, formatPrice } from '../../../utils/format';
import type { AdminCustomerRow, PaginationMeta } from '../../../types';

interface CustomersTabProps {
  customers: AdminCustomerRow[];
  pagination: PaginationMeta;
  loading: boolean;
  error: string;
  query: string;
  statusFilter: string;
  sort: string;
  canManage?: boolean;
  canDelete?: boolean;
  onQueryChange: (q: string) => void;
  onStatusFilterChange: (status: string) => void;
  onSortChange: (sort: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onToggleStatus?: (customer: AdminCustomerRow) => void;
  onDeleteCustomer: (customer: AdminCustomerRow) => void;
  onRestoreCustomer?: (customer: AdminCustomerRow) => void;
}

export function CustomersTab({
  customers,
  pagination,
  loading,
  error,
  query,
  statusFilter,
  sort,
  canManage = true,
  canDelete = true,
  onQueryChange,
  onStatusFilterChange,
  onSortChange,
  onPageChange,
  onRetry,
  onResetFilters,
  onToggleStatus,
  onDeleteCustomer,
  onRestoreCustomer,
}: CustomersTabProps) {
  const searchId = useId();
  const statusId = useId();
  const sortId = useId();
  const hasFilters = Boolean(query.trim() || statusFilter !== 'all' || sort !== 'id_asc');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <label htmlFor={searchId} className="visually-hidden">
            Search customers by name, email, or phone
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search customer name, email, or phone..."
            className="w-full max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
          />
          <label htmlFor={statusId} className="visually-hidden">
            Filter customers by account status
          </label>
          <select
            id={statusId}
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
          >
            <option value="all">All Non-Archived</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived (Soft Deleted)</option>
          </select>
          <label htmlFor={sortId} className="visually-hidden">
            Sort customers
          </label>
          <select
            id={sortId}
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
          >
            <option value="id_asc">Oldest Member</option>
            <option value="newest">Newest Member</option>
            <option value="orders_desc">Most Orders</option>
            <option value="spent_desc">Highest Spend</option>
          </select>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {pagination.totalItems} customer(s)
        </span>
      </div>

      {loading && customers.length === 0 ? (
        <TableSkeleton rows={5} columns={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : customers.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching customers found' : 'No registered customers yet'}
          description={
            hasFilters
              ? 'Try clearing your search or status filter.'
              : 'Registered customer profiles will appear here.'
          }
          actionLabel={hasFilters ? 'Clear Filters' : undefined}
          onAction={hasFilters ? onResetFilters : undefined}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-sm">
              <caption className="visually-hidden">Registered customers directory</caption>
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th scope="col" className="px-5 py-3.5">Customer</th>
                  <th scope="col" className="px-5 py-3.5">Status</th>
                  <th scope="col" className="px-5 py-3.5">Phone</th>
                  <th scope="col" className="px-5 py-3.5">Orders</th>
                  <th scope="col" className="px-5 py-3.5">Lifetime Spend</th>
                  <th scope="col" className="px-5 py-3.5">Joined</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {customers.map((c) => {
                  const isArchived = Boolean(c.deletedAt);
                  const isSuspended = c.status === 'suspended';
                  return (
                    <tr key={c.id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-[var(--text-main)]">{c.name}</p>
                          {c.role === 'vip' && (
                            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--accent-text)]">
                              VIP
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)]">
                          {c.email}
                          {c.emailVerified ? ' · Verified' : ' · Unverified'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        {isArchived ? (
                          <span className="inline-flex rounded-full border border-[var(--border-strong)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                            Archived
                          </span>
                        ) : isSuspended ? (
                          <span className="inline-flex rounded-full bg-[var(--danger-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--danger-text)]">
                            Suspended
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-text)]">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--text-muted)]">{c.phone}</td>
                      <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-[var(--text-main)]">
                        {c.ordersCount}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-main)]">
                        {formatPrice(c.totalSpent)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--text-muted)]">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {isArchived ? (
                            canDelete &&
                            onRestoreCustomer && (
                              <button
                                type="button"
                                aria-label={`Restore customer ${c.name}`}
                                onClick={() => onRestoreCustomer(c)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--bg-muted)]"
                              >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                Restore
                              </button>
                            )
                          ) : (
                            <>
                              {canManage && onToggleStatus && (
                                <button
                                  type="button"
                                  aria-label={
                                    isSuspended
                                      ? `Activate customer ${c.name}`
                                      : `Suspend customer ${c.name}`
                                  }
                                  onClick={() => onToggleStatus(c)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
                                >
                                  {isSuspended ? (
                                    <>
                                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                      Activate
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="h-3 w-3" aria-hidden="true" />
                                      Suspend
                                    </>
                                  )}
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  aria-label={`Archive customer ${c.name}`}
                                  onClick={() => onDeleteCustomer(c)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--danger-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--danger-text)] hover:bg-[var(--danger-bg)]"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  Archive
                                </button>
                              )}
                            </>
                          )}
                        </div>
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
            itemLabel="customers"
            ariaLabel="Customers pagination"
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
}
