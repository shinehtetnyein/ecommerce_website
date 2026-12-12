import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Layers, ListOrdered, Loader2, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { FilterState, ProductFilters } from '../components/ProductFilters';
import { ProductGrid } from '../components/ProductGrid';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { LoadingSkeleton } from '../../../components/feedback/LoadingSpinner';
import { SmoothContent } from '../../../components/common/SmoothContent';
import { Pagination } from '../../../components/common/Pagination';
import { Dialog } from '../../../components/common/Dialog';
import { useDebounce } from '../../../hooks/useDebounce';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { useIntersectionObserver } from '../../../hooks/useIntersectionObserver';
import { apiRequest } from '../../../services/api/axiosInstance';
import { isImeComposingEvent } from '../../../utils/validation';
import { Product, ProductsResponse } from '../../../types';

const PAGE_LIMIT = 6;

export function ShopPage() {
  useDocumentTitle('Laptop Catalog');
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    category: searchParams.get('category') || 'All',
    brand: searchParams.get('brand') || 'All',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minRating: searchParams.get('minRating') || '',
    inStock: searchParams.get('inStock') === 'true',
  });
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [collection, setCollection] = useState(searchParams.get('collection') || '');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(
    Number.parseInt(searchParams.get('page') || '1', 10) || 1
  );
  const [browseMode, setBrowseMode] = useState<'paged' | 'infinite'>('paged');
  const [infiniteItems, setInfiniteItems] = useState<Product[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);

  const debouncedQuery = useDebounce(searchInput.trim(), 300);
  const debouncedMinPrice = useDebounce(filters.minPrice, 350);
  const debouncedMaxPrice = useDebounce(filters.maxPrice, 350);

  const [data, setData] = useState<ProductsResponse | null>(null);
  const [displayedKey, setDisplayedKey] = useState('initial');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const searchInputId = useId();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const lastWrittenParamsRef = useRef<string>(searchParams.toString());
  const loadMoreAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const incoming = searchParams.toString();
    if (incoming === lastWrittenParamsRef.current) return;
    lastWrittenParamsRef.current = incoming;
    setFilters({
      category: searchParams.get('category') || 'All',
      brand: searchParams.get('brand') || 'All',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minRating: searchParams.get('minRating') || '',
      inStock: searchParams.get('inStock') === 'true',
    });
    setSort(searchParams.get('sort') || 'featured');
    setCollection(searchParams.get('collection') || '');
    setSearchInput(searchParams.get('q') || '');
    setPage(Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  }, [searchParams]);

  const buildApiParams = useCallback(
    (targetPage: number) => {
      const params = new URLSearchParams();
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.brand !== 'All') params.set('brand', filters.brand);
      if (debouncedMinPrice) params.set('minPrice', debouncedMinPrice);
      if (debouncedMaxPrice) params.set('maxPrice', debouncedMaxPrice);
      if (filters.minRating) params.set('minRating', filters.minRating);
      if (filters.inStock) params.set('inStock', 'true');
      if (collection) params.set('collection', collection);
      if (debouncedQuery) params.set('q', debouncedQuery);
      params.set('sort', sort);
      params.set('page', String(targetPage));
      params.set('limit', String(PAGE_LIMIT));
      return params;
    },
    [
      collection,
      debouncedMaxPrice,
      debouncedMinPrice,
      debouncedQuery,
      filters.brand,
      filters.category,
      filters.inStock,
      filters.minRating,
      sort,
    ]
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.category !== 'All') params.set('category', filters.category);
    if (filters.brand !== 'All') params.set('brand', filters.brand);
    if (debouncedMinPrice) params.set('minPrice', debouncedMinPrice);
    if (debouncedMaxPrice) params.set('maxPrice', debouncedMaxPrice);
    if (filters.minRating) params.set('minRating', filters.minRating);
    if (filters.inStock) params.set('inStock', 'true');
    if (collection) params.set('collection', collection);
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (sort !== 'featured') params.set('sort', sort);
    if (browseMode === 'paged' && page > 1) params.set('page', String(page));

    const serialized = params.toString();
    if (serialized !== lastWrittenParamsRef.current) {
      lastWrittenParamsRef.current = serialized;
      setSearchParams(params, { replace: true });
    }
  }, [
    browseMode,
    collection,
    debouncedMaxPrice,
    debouncedMinPrice,
    debouncedQuery,
    filters.brand,
    filters.category,
    filters.inStock,
    filters.minRating,
    page,
    setSearchParams,
    sort,
  ]);

  const fetchPage = browseMode === 'infinite' ? 1 : page;

  const fetchProducts = useCallback(
    async (signal?: AbortSignal) => {
      loadMoreAbortRef.current?.abort();
      loadMoreAbortRef.current = null;
      setLoadingMore(false);
      setLoading(true);
      setError('');
      try {
        const apiParams = buildApiParams(fetchPage);
        const res = await apiRequest<ProductsResponse>(
          `/api/products?${apiParams.toString()}`,
          { signal }
        );
        setData(res);
        setInfiniteItems(res.items);
        if (browseMode === 'infinite') {
          apiParams.delete('page');
        }
        setDisplayedKey(`${browseMode}:${apiParams.toString()}`);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load catalog');
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [browseMode, buildApiParams, fetchPage]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal);
    return () => {
      controller.abort();
      loadMoreAbortRef.current?.abort();
    };
  }, [fetchProducts]);

  const loadMoreInfinite = useCallback(async () => {
    if (
      browseMode !== 'infinite' ||
      loading ||
      loadingMore ||
      !data ||
      page >= data.totalPages
    ) {
      return;
    }

    const controller = new AbortController();
    loadMoreAbortRef.current = controller;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const res = await apiRequest<ProductsResponse>(
        `/api/products?${buildApiParams(nextPage).toString()}`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setPage(nextPage);
      setData(res);
      setInfiniteItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...res.items.filter((item) => !seen.has(item.id))];
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      // Keep already visible products cleanly
    } finally {
      if (loadMoreAbortRef.current === controller) {
        loadMoreAbortRef.current = null;
        setLoadingMore(false);
      }
    }
  }, [browseMode, buildApiParams, data, loading, loadingMore, page]);

  const hasMoreInfinite = browseMode === 'infinite' && Boolean(data && page < data.totalPages);
  useIntersectionObserver(
    sentinelRef,
    loadMoreInfinite,
    hasMoreInfinite && !loading && !loadingMore
  );

  const handleFilterChange = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const handleReset = () => {
    setFilters({
      category: 'All',
      brand: 'All',
      minPrice: '',
      maxPrice: '',
      minRating: '',
      inStock: false,
    });
    setSort('featured');
    setSearchInput('');
    setCollection('');
    setPage(1);
  };

  const collectionHeading =
    collection === 'new'
      ? 'New Arrivals'
      : collection === 'bestseller'
        ? 'Best Sellers'
        : collection === 'trending'
          ? 'Trending Laptops'
          : filters.category !== 'All'
            ? `${filters.category} Laptops`
            : 'All Laptops';

  const visibleProducts = browseMode === 'infinite' ? infiniteItems : data?.items ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
          {collectionHeading}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Filter by line, price range, rating, and availability.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)] lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
            </button>

            <label htmlFor={searchInputId} className="visually-hidden">
              Search catalog by model, processor, or category
            </label>
            <input
              id={searchInputId}
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isImeComposingEvent(e)) {
                  e.preventDefault();
                }
              }}
              placeholder="Search by model, CPU, or category..."
              className="w-full max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span aria-live="polite" className="hidden font-mono text-xs tabular-nums text-[var(--text-muted)] sm:inline">
              {data ? `${data.totalItems} models` : ''}
            </span>

            <div
              role="group"
              aria-label="Browse view mode"
              className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={browseMode === 'paged'}
                onClick={() => {
                  setBrowseMode('paged');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  browseMode === 'paged'
                    ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                Pages
              </button>
              <button
                type="button"
                aria-pressed={browseMode === 'infinite'}
                onClick={() => {
                  setBrowseMode('infinite');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  browseMode === 'infinite'
                    ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Infinite
              </button>
            </div>

            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-main)]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Highest Rated</option>
              <option value="discount_desc">Biggest Savings</option>
              <option value="newest">Newest</option>
              <option value="bestselling">Best Selling</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside aria-label="Catalog filters" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5">
            <ProductFilters
              filters={filters}
              categories={data?.facets.categories || ['Ultrabooks', 'Gaming', 'Business', 'Everyday']}
              brands={data?.facets.brands || ['XPS', 'Alienware', 'Latitude', 'Inspiron']}
              facetMinPrice={data?.facets.minPrice}
              facetMaxPrice={data?.facets.maxPrice}
              onChange={handleFilterChange}
              onReset={handleReset}
            />
          </div>
        </aside>

        <div className="lg:col-span-9">
          {!data && loading ? (
            <LoadingSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => fetchProducts()} />
          ) : (
            <>
              <SmoothContent transitionKey={displayedKey} busy={loading}>
                {visibleProducts.length === 0 ? (
                  <EmptyState
                    title="No matching laptops found"
                    description="Try clearing your price bounds or switching categories to view our full lineup."
                    actionLabel="Reset All Filters"
                    onAction={handleReset}
                  />
                ) : (
                  <ProductGrid products={visibleProducts} columns={3} />
                )}
              </SmoothContent>

              {visibleProducts.length > 0 && browseMode === 'paged' && data && (
                <Pagination
                  currentPage={data.currentPage}
                  totalPages={data.totalPages}
                  totalItems={data.totalItems}
                  perPage={data.perPage}
                  itemLabel="models"
                  ariaLabel="Catalog pagination"
                  onPageChange={(next) => {
                    setPage(next);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {visibleProducts.length > 0 && browseMode === 'infinite' && (
                <div className="mt-8 flex flex-col items-center gap-3 border-t border-[var(--border-subtle)] pt-6">
                  <p className="text-xs text-[var(--text-muted)]">
                    Showing <span className="font-mono tabular-nums">{visibleProducts.length}</span> of{' '}
                    <span className="font-mono tabular-nums">{data?.totalItems ?? visibleProducts.length}</span> models
                  </p>
                  {hasMoreInfinite && (
                    <div ref={sentinelRef}>
                      <button
                        type="button"
                        disabled={loadingMore}
                        onClick={loadMoreInfinite}
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
                      >
                        {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        {loadingMore ? 'Loading more...' : 'Load More Models'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Dialog
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Catalog"
        variant="drawer-left"
        closedby="any"
      >
        <div className="p-6">
          <ProductFilters
            filters={filters}
            categories={data?.facets.categories || ['Ultrabooks', 'Gaming', 'Business', 'Everyday']}
            brands={data?.facets.brands || ['XPS', 'Alienware', 'Latitude', 'Inspiron']}
            facetMinPrice={data?.facets.minPrice}
            facetMaxPrice={data?.facets.maxPrice}
            onChange={(patch) => handleFilterChange(patch)}
            onReset={() => {
              handleReset();
              setMobileFiltersOpen(false);
            }}
          />
        </div>
      </Dialog>
    </div>
  );
}
