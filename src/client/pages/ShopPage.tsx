import { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { FilterState, ProductFilters } from '../components/ProductFilters';
import { ProductGrid } from '../components/ProductGrid';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/States';
import { apiRequest } from '../lib/api';
import { Product } from '../types';

interface ProductsResponse {
  items: Product[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  facets: {
    categories: string[];
    brands: string[];
  };
}

export function ShopPage() {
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
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [page, setPage] = useState(
    Number.parseInt(searchParams.get('page') || '1', 10) || 1
  );

  const [data, setData] = useState<ProductsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Sync URL query params into state when navigating from Navbar links
  useEffect(() => {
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
    setSearchQuery(searchParams.get('q') || '');
    setPage(Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  }, [searchParams]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.brand !== 'All') params.set('brand', filters.brand);
      if (filters.minPrice) params.set('minPrice', filters.minPrice);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
      if (filters.minRating) params.set('minRating', filters.minRating);
      if (filters.inStock) params.set('inStock', 'true');
      if (collection) params.set('collection', collection);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '6');

      const res = await apiRequest<ProductsResponse>(
        `/api/products?${params.toString()}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalog');
    } finally {
      setLoading(false);
    }
  }, [collection, filters, page, searchQuery, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateUrlParams = (
    nextFilters: FilterState,
    nextSort: string,
    nextQuery: string,
    nextCollection: string,
    nextPage: number
  ) => {
    const params = new URLSearchParams();
    if (nextFilters.category !== 'All') params.set('category', nextFilters.category);
    if (nextFilters.brand !== 'All') params.set('brand', nextFilters.brand);
    if (nextFilters.minPrice) params.set('minPrice', nextFilters.minPrice);
    if (nextFilters.maxPrice) params.set('maxPrice', nextFilters.maxPrice);
    if (nextFilters.minRating) params.set('minRating', nextFilters.minRating);
    if (nextFilters.inStock) params.set('inStock', 'true');
    if (nextCollection) params.set('collection', nextCollection);
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    if (nextSort !== 'featured') params.set('sort', nextSort);
    if (nextPage > 1) params.set('page', String(nextPage));
    setSearchParams(params);
  };

  const handleFilterChange = (patch: Partial<FilterState>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    setPage(1);
    updateUrlParams(next, sort, searchQuery, collection, 1);
  };

  const handleReset = () => {
    const reset: FilterState = {
      category: 'All',
      brand: 'All',
      minPrice: '',
      maxPrice: '',
      minRating: '',
      inStock: false,
    };
    setFilters(reset);
    setSort('featured');
    setSearchQuery('');
    setCollection('');
    setPage(1);
    setSearchParams(new URLSearchParams());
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#111827]/8 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
          {collectionHeading}
        </h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">
          Filter by line, price range, rating, and availability.
        </p>

        {/* Top Controls Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm font-medium text-[#111827] lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                setPage(1);
                updateUrlParams(filters, sort, val, collection, 1);
              }}
              placeholder="Search by model, CPU, or category..."
              className="w-full max-w-sm rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs tabular-nums text-[#6B7280] sm:inline">
              {data ? `${data.totalItems} models` : ''}
            </span>
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value;
                setSort(nextSort);
                setPage(1);
                updateUrlParams(filters, nextSort, searchQuery, collection, 1);
              }}
              className="rounded-lg border border-[#111827]/12 bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#6366F1] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest</option>
              <option value="bestselling">Best Selling</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-5">
            <ProductFilters
              filters={filters}
              categories={data?.facets.categories || ['Ultrabooks', 'Gaming', 'Business', 'Everyday']}
              brands={data?.facets.brands || ['XPS', 'Alienware', 'Latitude', 'Inspiron']}
              onChange={handleFilterChange}
              onReset={handleReset}
            />
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9">
          {loading ? (
            <LoadingSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={fetchProducts} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No matching laptops found"
              description="Try clearing your price bounds or switching categories to view our full lineup."
              actionLabel="Reset All Filters"
              onAction={handleReset}
            />
          ) : (
            <>
              <ProductGrid products={data.items} columns={3} />

              {data.totalPages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="mt-10 flex items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    disabled={data.currentPage <= 1}
                    onClick={() => {
                      const next = data.currentPage - 1;
                      setPage(next);
                      updateUrlParams(filters, sort, searchQuery, collection, next);
                    }}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: data.totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => {
                          setPage(pNum);
                          updateUrlParams(filters, sort, searchQuery, collection, pNum);
                        }}
                        className={`h-9 w-9 rounded-lg font-mono text-xs font-medium tabular-nums transition-colors ${
                          pNum === data.currentPage
                            ? 'bg-[#111827] text-white'
                            : 'border border-[#111827]/12 bg-white text-[#111827] hover:bg-[#F3F4F6]'
                        }`}
                      >
                        {pNum}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={data.currentPage >= data.totalPages}
                    onClick={() => {
                      const next = data.currentPage + 1;
                      setPage(next);
                      updateUrlParams(filters, sort, searchQuery, collection, next);
                    }}
                    className="rounded-lg border border-[#111827]/12 bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-40"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-[#111827]/40"
          />
          <div className="relative z-10 flex h-full w-80 max-w-full flex-col overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Filter Catalog
              </h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ProductFilters
              filters={filters}
              categories={data?.facets.categories || ['Ultrabooks', 'Gaming', 'Business', 'Everyday']}
              brands={data?.facets.brands || ['XPS', 'Alienware', 'Latitude', 'Inspiron']}
              onChange={(patch) => handleFilterChange(patch)}
              onReset={() => {
                handleReset();
                setMobileFiltersOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
