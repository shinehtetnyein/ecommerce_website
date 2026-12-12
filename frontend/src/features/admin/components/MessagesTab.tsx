import { useId } from 'react';
import { Trash2 } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { TableSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Pagination } from '../../../components/common/Pagination';
import { formatDate } from '../../../utils/format';
import type { PaginationMeta, SupportMessageRow } from '../../../types';

interface MessagesTabProps {
  messages: SupportMessageRow[];
  pagination: PaginationMeta;
  loading: boolean;
  error: string;
  query: string;
  sort: string;
  canDelete?: boolean;
  onQueryChange: (q: string) => void;
  onSortChange: (sort: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onDeleteMessage: (message: SupportMessageRow) => void;
}

export function MessagesTab({
  messages,
  pagination,
  loading,
  error,
  query,
  sort,
  canDelete = true,
  onQueryChange,
  onSortChange,
  onPageChange,
  onRetry,
  onResetFilters,
  onDeleteMessage,
}: MessagesTabProps) {
  const searchId = useId();
  const sortId = useId();
  const hasFilters = Boolean(query.trim() || sort !== 'newest');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <label htmlFor={searchId} className="visually-hidden">
            Search support messages
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search sender, email, subject, or message..."
            className="w-full max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
          />
          <label htmlFor={sortId} className="visually-hidden">
            Sort messages
          </label>
          <select
            id={sortId}
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {pagination.totalItems} inquiry(s)
        </span>
      </div>

      {loading && messages.length === 0 ? (
        <TableSkeleton rows={4} columns={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : messages.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching support messages' : 'Support inbox is clear'}
          description={
            hasFilters
              ? 'Try clearing your search terms.'
              : 'New messages from the customer Contact page will appear here.'
          }
          actionLabel={hasFilters ? 'Clear Search' : undefined}
          onAction={hasFilters ? onResetFilters : undefined}
        />
      ) : (
        <>
          <div className="space-y-4">
            {messages.map((m) => (
              <article
                key={m.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-main)]">{m.subject}</h3>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {m.senderName} · {m.senderEmail} · {formatDate(m.createdAt)}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label={`Dismiss message ${m.subject}`}
                      onClick={() => onDeleteMessage(m)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Dismiss
                    </button>
                  )}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-main)]">{m.msg}</p>
              </article>
            ))}
          </div>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            perPage={pagination.perPage}
            itemLabel="messages"
            ariaLabel="Support inbox pagination"
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
}
