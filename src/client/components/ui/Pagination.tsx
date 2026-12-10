import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
  ariaLabel?: string;
}

function getVisiblePages(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  perPage,
  onPageChange,
  itemLabel = 'items',
  ariaLabel = 'Pagination',
}: PaginationProps) {
  if (totalItems === 0 || totalPages <= 1) return null;

  const from = (currentPage - 1) * perPage + 1;
  const to = Math.min(currentPage * perPage, totalItems);
  const visiblePages = getVisiblePages(currentPage, totalPages);

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5 sm:flex-row">
      <p className="text-xs text-[var(--text-muted)]">
        Showing{' '}
        <span className="font-mono font-medium tabular-nums text-[var(--text-main)]">
          {from}–{to}
        </span>{' '}
        of{' '}
        <span className="font-mono font-medium tabular-nums text-[var(--text-main)]">
          {totalItems}
        </span>{' '}
        {itemLabel}
      </p>

      <nav aria-label={ariaLabel} className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </button>

        {visiblePages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-1.5 text-xs text-[var(--text-muted)]"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-label={`Page ${entry}`}
              aria-current={entry === currentPage ? 'page' : undefined}
              className={`min-w-[2rem] rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                entry === currentPage
                  ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                  : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
