import { PackageOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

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
