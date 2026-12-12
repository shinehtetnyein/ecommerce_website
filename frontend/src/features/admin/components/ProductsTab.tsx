import React, { useId } from 'react';
import { Pencil, RotateCcw, Search, Trash2 } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { TableSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Pagination } from '../../../components/common/Pagination';
import { formatPrice } from '../../../utils/format';
import type { AdminVariantRow, PaginationMeta } from '../../../types';

interface ProductsTabProps {
  variants: AdminVariantRow[];
  pagination: PaginationMeta;
  facets: { categories: string[]; brands: string[] };
  loading: boolean;
  error: string;
  query: string;
  category: string;
  brand: string;
  stockStatus: string;
  sort: string;
  canWrite?: boolean;
  canDelete?: boolean;
  onQueryChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onBrandChange: (brand: string) => void;
  onStockStatusChange: (status: string) => void;
  onSortChange: (sort: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onEditVariant: (row: AdminVariantRow) => void;
  onDeleteVariant: (row: AdminVariantRow) => void;
  onRestoreVariant?: (row: AdminVariantRow) => void;
}

export function ProductsTab({
  variants,
  pagination,
  facets,
  loading,
  error,
  query,
  category,
  brand,
  stockStatus,
  sort,
  canWrite = true,
  canDelete = true,
  onQueryChange,
  onCategoryChange,
  onBrandChange,
  onStockStatusChange,
  onSortChange,
  onPageChange,
  onRetry,
  onResetFilters,
  onEditVariant,
  onDeleteVariant,
  onRestoreVariant,
}: ProductsTabProps) {
  const searchId = useId();
  const catId = useId();
  const brandId = useId();
  const stockId = useId();
  const sortId = useId();
  const hasFilters = Boolean(
    query.trim() || category !== 'all' || brand !== 'all' || stockStatus !== 'all' || sort !== 'id_asc'
  );

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] max-w-md flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <label htmlFor={searchId} className="visually-hidden">
              Search laptop model, category, or finish
            </label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search laptop model, category, color..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text-main)]"
            />
          </div>
          <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
            {pagination.totalItems} active SKU variant(s)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor={catId} className="visually-hidden">Category filter</label>
            <select
              id={catId}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            >
              <option value="all">All Categories</option>
              {facets.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={brandId} className="visually-hidden">Brand filter</label>
            <select
              id={brandId}
              value={brand}
              onChange={(e) => onBrandChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            >
              <option value="all">All Brands</option>
              {facets.brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={stockId} className="visually-hidden">Stock availability filter</label>
            <select
              id={stockId}
              value={stockStatus}
              onChange={(e) => onStockStatusChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            >
              <option value="all">All Stock Levels</option>
              <option value="in_stock">In Stock (&gt; 0)</option>
              <option value="low">Low Stock (1–5)</option>
              <option value="out">Out of Stock (0)</option>
              <option value="archived">Archived (Soft Deleted)</option>
            </select>
          </div>
          <div>
            <label htmlFor={sortId} className="visually-hidden">Sort SKU variants</label>
            <select
              id={sortId}
              value={sort}
              onChange={(e) => onSortChange(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-main)]"
            >
              <option value="id_asc">Default SKU Order</option>
              <option value="name_asc">Product Name (A–Z)</option>
              <option value="stock_asc">Stock: Low to High</option>
              <option value="stock_desc">Stock: High to Low</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {loading && variants.length === 0 ? (
        <TableSkeleton rows={6} columns={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : variants.length === 0 ? (
        <EmptyState
          title="No SKU variants found"
          description="Try clearing your search or stock filter, or add a new product above."
          actionLabel={hasFilters ? 'Reset Filters' : undefined}
          onAction={hasFilters ? onResetFilters : undefined}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-sm">
              <caption className="visually-hidden">Product SKU inventory table</caption>
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th scope="col" className="px-5 py-3.5">Product</th>
                  <th scope="col" className="px-5 py-3.5">Category</th>
                  <th scope="col" className="px-5 py-3.5">Finish / Variant</th>
                  <th scope="col" className="px-5 py-3.5">Price</th>
                  <th scope="col" className="px-5 py-3.5">Stock</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {variants.map((row) => (
                  <tr key={row.pd_id} className="hover:bg-[var(--bg-subtle)]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-subtle)] p-1">
                          <img
                            src={row.imageUrl}
                            alt={row.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div>
                          <p className="font-medium text-[var(--text-main)]">{row.name}</p>
                          <p className="text-xs text-[var(--text-muted)]">{row.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[var(--text-muted)]">{row.category}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-main)]">
                        <span
                          className="h-3 w-3 rounded-full border border-[var(--border-strong)]"
                          style={{ backgroundColor: row.hex }}
                          aria-hidden="true"
                        />
                        {row.color}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-main)]">
                      {formatPrice(row.price)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm tabular-nums">
                      <span
                        className={
                          row.stock_qty <= 3
                            ? 'font-semibold text-[var(--danger-text)]'
                            : 'text-[var(--text-main)]'
                        }
                      >
                        {row.stock_qty}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {row.deletedAt ? (
                          canWrite &&
                          onRestoreVariant && (
                            <button
                              type="button"
                              onClick={() => onRestoreVariant(row)}
                              aria-label={`Restore ${row.name} (${row.color})`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-text)] hover:bg-[var(--bg-muted)]"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Restore
                            </button>
                          )
                        ) : (
                          <>
                            {canWrite && (
                              <button
                                type="button"
                                onClick={() => onEditVariant(row)}
                                aria-label={`Edit ${row.name} (${row.color})`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                                Edit
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => onDeleteVariant(row)}
                                aria-label={`Remove ${row.name} (${row.color})`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--danger-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--danger-text)] hover:bg-[var(--danger-bg)]"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                Remove
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            perPage={pagination.perPage}
            itemLabel="SKU variants"
            ariaLabel="Inventory pagination"
            onPageChange={onPageChange}
          />
        </>
      )}
    </div>
  );
}
