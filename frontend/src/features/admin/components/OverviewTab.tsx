import { Box } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { TableSkeleton } from '../../../components/feedback/LoadingSpinner';
import { formatPrice } from '../../../utils/format';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../../constants';
import type { DashboardData } from '../../../types';

interface OverviewTabProps {
  dashboard: DashboardData | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onViewAllOrders: () => void;
}

export function OverviewTab({
  dashboard,
  loading,
  error,
  onRetry,
  onViewAllOrders,
}: OverviewTabProps) {
  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <div role="status" aria-label="Loading KPI summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          ))}
        </div>
        <TableSkeleton rows={5} columns={5} />
      </div>
    );
  }

  if (error && !dashboard) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (!dashboard) return null;

  const maxDayRevenue = Math.max(1, ...dashboard.daySeries.map((d) => d.revenue));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total Revenue',
            value: formatPrice(dashboard.kpis.totalRevenue),
            sub: `${dashboard.kpis.totalOrders} total orders`,
          },
          {
            label: 'Pending Queue',
            value: String(dashboard.kpis.pendingOrders),
            sub: 'Awaiting dispatch or review',
          },
          {
            label: 'Units in Stock',
            value: String(dashboard.kpis.totalStock),
            sub: `Across ${dashboard.kpis.productsCount} laptop models`,
          },
          {
            label: 'Registered Customers',
            value: String(dashboard.kpis.users),
            sub: `${dashboard.kpis.messages} support inquiries`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <p className="text-xs font-medium text-[var(--text-muted)]">{kpi.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-main)]">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
                7-Day Revenue Trend
              </h2>
              <p className="text-xs text-[var(--text-muted)]">Non-cancelled storefront orders</p>
            </div>
            <Box className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          </div>

          <div className="mt-6 flex h-44 items-end gap-3 border-b border-[var(--border-subtle)] pb-2">
            {dashboard.daySeries.map((day) => {
              const heightPct = Math.max(6, Math.round((day.revenue / maxDayRevenue) * 100));
              return (
                <div key={day.label} className="group flex flex-1 flex-col items-center gap-2">
                  <div className="relative flex h-36 w-full items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${formatPrice(day.revenue)} (${day.orders} orders)`}
                      className={`w-full max-w-[32px] rounded-t-md transition-colors ${
                        day.revenue > 0
                          ? 'bg-[#4F46E5] group-hover:bg-[var(--brand-solid)]'
                          : 'bg-[var(--bg-muted)]'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    {day.label.split(' ')[1]}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>7-day cumulative</span>
            <span className="font-mono font-semibold tabular-nums text-[var(--text-main)]">
              {formatPrice(dashboard.daySeries.reduce((sum, d) => sum + d.revenue, 0))}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
              Recent Orders
            </h2>
            <button
              type="button"
              onClick={onViewAllOrders}
              className="text-xs font-semibold text-[var(--accent-text)] hover:underline"
            >
              Manage all orders
            </button>
          </div>

          {dashboard.recentOrders.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No orders yet"
                description="Recent storefront orders will appear here as customers check out."
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="visually-hidden">Recent storefront orders</caption>
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th scope="col" className="py-2.5 pr-4">Order</th>
                    <th scope="col" className="py-2.5 pr-4">Customer</th>
                    <th scope="col" className="py-2.5 pr-4">Status</th>
                    <th scope="col" className="py-2.5 pr-4">Payment</th>
                    <th scope="col" className="py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {dashboard.recentOrders.map((ord) => (
                    <tr key={ord.order_id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-[var(--text-main)]">
                        {ord.order_id}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[var(--text-main)]">{ord.customerName}</p>
                        <p className="text-xs text-[var(--text-muted)]">{ord.city}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium capitalize text-[var(--text-main)]">
                        {ORDER_STATUS_LABELS[ord.order_status] || ord.order_status}
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                        {PAYMENT_STATUS_LABELS[ord.paymentStatus] || ord.paymentStatus}
                      </td>
                      <td className="py-3 text-right font-mono text-sm font-semibold tabular-nums text-[var(--text-main)]">
                        {formatPrice(ord.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
