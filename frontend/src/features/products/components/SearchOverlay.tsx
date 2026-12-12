import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Clock, Loader2, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../../hooks/useStore';
import { useDebounce } from '../../../hooks/useDebounce';
import { useIntersectionObserver } from '../../../hooks/useIntersectionObserver';
import { apiRequest } from '../../../services/api/axiosInstance';
import { formatPrice } from '../../../utils/format';
import { isImeComposingEvent } from '../../../utils/validation';
import { Product, ProductsResponse } from '../../../types';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { Dialog } from '../../../components/common/Dialog';

const PAGE_SIZE = 6;

export function SearchOverlay() {
  const { isSearchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query.trim(), 200);
  const [results, setResults] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('va_recent_searches');
      return saved ? JSON.parse(saved) : ['XPS 14', 'Alienware', 'Latitude'];
    } catch {
      return ['XPS 14', 'Alienware', 'Latitude'];
    }
  });
  const searchInputId = useId();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSearchOpen) return;

    const controller = new AbortController();
    const fetchInitial = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: '1', limit: String(PAGE_SIZE) });
        if (debouncedQuery) params.set('q', debouncedQuery);
        const data = await apiRequest<ProductsResponse>(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        setResults(data.items);
        setPage(data.currentPage);
        setTotalPages(data.totalPages);
        setTotalItems(data.totalItems);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to search products.');
        setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchInitial();
    return () => controller.abort();
  }, [debouncedQuery, isSearchOpen]);

  const loadMore = useCallback(async () => {
    if (!isSearchOpen || loading || loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const params = new URLSearchParams({
        page: String(nextPage),
        limit: String(PAGE_SIZE),
      });
      if (debouncedQuery) params.set('q', debouncedQuery);
      const data = await apiRequest<ProductsResponse>(`/api/products?${params.toString()}`);
      setResults((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...data.items.filter((item) => !seen.has(item.id))];
      });
      setPage(data.currentPage);
      setTotalPages(data.totalPages);
      setTotalItems(data.totalItems);
    } catch {
      // Keep already loaded results cleanly
    } finally {
      setLoadingMore(false);
    }
  }, [debouncedQuery, isSearchOpen, loading, loadingMore, page, totalPages]);

  const hasMore = page < totalPages;
  useIntersectionObserver(sentinelRef, loadMore, isSearchOpen && hasMore && !loading && !loadingMore);

  const saveSearchTerm = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecentSearches(next);
    try {
      sessionStorage.setItem('va_recent_searches', JSON.stringify(next));
    } catch {
      // ignore storage failure
    }
  };

  const submitSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = query.trim();
    if (clean) saveSearchTerm(clean);
    setSearchOpen(false);
    navigate(clean ? `/shop?q=${encodeURIComponent(clean)}` : '/shop');
  };

  return (
    <Dialog
      open={isSearchOpen}
      onClose={() => setSearchOpen(false)}
      title="Search laptops and catalog"
      hideHeader
      maxWidthClass="max-w-2xl"
      closedby="any"
    >
      <div className="flex max-h-[80dvh] flex-col">
        <form
          onSubmit={submitSearch}
          className="flex shrink-0 items-center gap-3 border-b border-[var(--border-subtle)] px-5 py-4"
        >
          <Search className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <label htmlFor={searchInputId} className="visually-hidden">
            Search laptops, processors, or categories
          </label>
          <input
            id={searchInputId}
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isImeComposingEvent(e)) {
                e.preventDefault();
              }
            }}
            placeholder="Search laptops, processors, or categories..."
            className="w-full bg-transparent text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {recentSearches.length > 0 && (
            <div className="mb-5">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Recent Searches
              </p>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-lg bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--border-subtle)]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p aria-live="polite" className="text-xs font-medium text-[var(--text-muted)]">
                {loading
                  ? 'Searching catalog...'
                  : debouncedQuery
                    ? `${totalItems} matching system${totalItems === 1 ? '' : 's'}`
                    : `Suggested Systems (${totalItems})`}
              </p>
              <button
                type="button"
                onClick={() => submitSearch()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
              >
                View all in catalog
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            {loading ? (
              <div role="status" aria-label="Searching products" className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-xl bg-[var(--bg-muted)]" />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={() => setQuery((q) => q)} />
            ) : results.length === 0 ? (
              <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-8 text-center text-sm text-[var(--text-muted)]">
                No laptops matched “{query}”. Try searching by category like Gaming or Ultrabooks.
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {results.map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (query.trim()) saveSearchTerm(query);
                          setSearchOpen(false);
                          navigate(`/product/${product.id}`);
                        }}
                        className="flex w-full items-center gap-4 rounded-xl px-2 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                      >
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-muted)] p-1.5">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-semibold text-[var(--text-main)]">
                            {product.name}
                          </p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {product.brand} · {product.category} · {product.specs.processor}
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-main)]">
                          {formatPrice(product.price)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>

                {hasMore && (
                  <div ref={sentinelRef} className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
                    >
                      {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                      {loadingMore ? 'Loading more...' : 'Load more results'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
