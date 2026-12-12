import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex items-center justify-center gap-2.5 py-10 text-sm text-[var(--text-muted)]"
    >
      <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-solid)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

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
