import { Star, X } from 'lucide-react';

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
  onChange,
  onReset,
}: {
  filters: FilterState;
  categories: string[];
  brands: string[];
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-[#111827]">Filters</h3>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#111827]"
        >
          <X className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Category */}
      <div className="border-t border-[#111827]/8 pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Category
        </p>
        <div className="space-y-1.5">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onChange({ category: cat })}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                filters.category === cat
                  ? 'bg-[#111827] font-medium text-white'
                  : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
              }`}
            >
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div className="border-t border-[#111827]/8 pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Line / Brand
        </p>
        <div className="space-y-1.5">
          {['All', ...brands].map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onChange({ brand: b })}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                filters.brand === b
                  ? 'bg-[#111827] font-medium text-white'
                  : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
              }`}
            >
              <span>{b}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="border-t border-[#111827]/8 pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Price Range (USD)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            className="w-full rounded-lg border border-[#111827]/12 bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#6366F1] focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            className="w-full rounded-lg border border-[#111827]/12 bg-white px-3 py-2 font-mono text-xs text-[#111827] focus:border-[#6366F1] focus:outline-none"
          />
        </div>
      </div>

      {/* Rating */}
      <div className="border-t border-[#111827]/8 pt-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          Minimum Rating
        </p>
        <div className="space-y-1.5">
          {[
            { label: 'All Ratings', value: '' },
            { label: '4.5+ Stars', value: '4.5' },
            { label: '4.8+ Stars', value: '4.8' },
          ].map((r) => (
            <button
              key={r.label}
              type="button"
              onClick={() => onChange({ minRating: r.value })}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors ${
                filters.minRating === r.value
                  ? 'bg-[#111827] font-medium text-white'
                  : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]'
              }`}
            >
              <Star className="h-3.5 w-3.5 fill-current" />
              <span>{r.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-[#111827]/8 pt-5">
        <label className="flex cursor-pointer items-center justify-between text-sm text-[#111827]">
          <span>In Stock Only</span>
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => onChange({ inStock: e.target.checked })}
            className="h-4 w-4 rounded border-[#111827]/20 text-[#6366F1] focus:ring-[#6366F1]"
          />
        </label>
      </div>
    </div>
  );
}
