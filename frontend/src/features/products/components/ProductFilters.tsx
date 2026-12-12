import { useId } from 'react';
import { Star, X } from 'lucide-react';
import { formatPrice } from '../../../utils/format';

export interface FilterState {
  category: string;
  brand: string;
  minPrice: string;
  maxPrice: string;
  minRating: string;
  inStock: boolean;
}

export function ProductFilters({
  filters,
  categories,
  brands,
  facetMinPrice,
  facetMaxPrice,
  onChange,
  onReset,
}: {
  filters: FilterState;
  categories: string[];
  brands: string[];
  facetMinPrice?: number;
  facetMaxPrice?: number;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
}) {
  const minInputId = useId();
  const maxInputId = useId();
  const inStockId = useId();

  const minVal = filters.minPrice !== '' ? Number(filters.minPrice) : null;
  const maxVal = filters.maxPrice !== '' ? Number(filters.maxPrice) : null;
  const invalidPriceRange =
    minVal !== null && maxVal !== null && !Number.isNaN(minVal) && !Number.isNaN(maxVal) && minVal > maxVal;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-[var(--text-main)]">Filters</h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
        >
          <X className="h-3 w-3" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Category
        </p>
        <div className="space-y-1.5">
          {['All', ...categories].map((cat) => {
            const active = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ category: cat })}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-[var(--brand-solid)] font-medium text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Line / Brand
        </p>
        <div className="space-y-1.5">
          {['All', ...brands].map((b) => {
            const active = filters.brand === b;
            return (
              <button
                key={b}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ brand: b })}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-[var(--brand-solid)] font-medium text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <span>{b}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Price Range (USD)
          </p>
          {facetMinPrice !== undefined && facetMaxPrice !== undefined && (
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {formatPrice(facetMinPrice)}–{formatPrice(facetMaxPrice)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={minInputId} className="visually-hidden">
              Minimum price in USD
            </label>
            <input
              id={minInputId}
              type="number"
              min="0"
              aria-invalid={invalidPriceRange ? 'true' : 'false'}
              placeholder="Min"
              value={filters.minPrice}
              onChange={(e) => onChange({ minPrice: e.target.value })}
              className="field-control w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-main)]"
            />
          </div>
          <div>
            <label htmlFor={maxInputId} className="visually-hidden">
              Maximum price in USD
            </label>
            <input
              id={maxInputId}
              type="number"
              min="0"
              aria-invalid={invalidPriceRange ? 'true' : 'false'}
              placeholder="Max"
              value={filters.maxPrice}
              onChange={(e) => onChange({ maxPrice: e.target.value })}
              className="field-control w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-main)]"
            />
          </div>
        </div>
        {invalidPriceRange && (
          <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">
            Min price should be less than max price.
          </p>
        )}
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Minimum Rating
        </p>
        <div className="space-y-1.5">
          {[
            { label: 'All Ratings', value: '' },
            { label: '4.5+ Stars', value: '4.5' },
            { label: '4.8+ Stars', value: '4.8' },
          ].map((r) => {
            const active = filters.minRating === r.value;
            return (
              <button
                key={r.label}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ minRating: r.value })}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-[var(--brand-solid)] font-medium text-[var(--brand-solid-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <label
          htmlFor={inStockId}
          className="flex cursor-pointer items-center justify-between text-sm text-[var(--text-main)]"
        >
          <span>In Stock Only</span>
          <input
            id={inStockId}
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => onChange({ inStock: e.target.checked })}
            className="h-4 w-4 rounded border-[var(--border-strong)]"
          />
        </label>
      </div>
    </div>
  );
}
