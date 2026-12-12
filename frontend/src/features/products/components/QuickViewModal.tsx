import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../../hooks/useStore';
import { formatPrice } from '../../../utils/format';
import { QuantitySelector } from '../../../components/common/QuantitySelector';
import { Button } from '../../../components/common/AppButton';
import { Dialog } from '../../../components/common/Dialog';
import { WishlistButton } from '../../wishlist/components/WishlistButton';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const addingRef = useRef(false);

  useEffect(() => {
    if (quickViewProduct) {
      const firstAvailable =
        quickViewProduct.variants.find((v) => v.stock_qty > 0) ||
        quickViewProduct.variants[0];
      setSelectedColor(firstAvailable?.color || '');
      setQty(1);
    }
  }, [quickViewProduct]);

  const activeVariant = quickViewProduct?.variants.find(
    (v) => v.color === selectedColor
  );

  const handleAdd = async () => {
    if (!quickViewProduct || addingRef.current) return;
    addingRef.current = true;
    try {
      const ok = await addToCart(quickViewProduct.id, selectedColor, qty, false);
      if (ok) setQuickViewProduct(null);
    } finally {
      addingRef.current = false;
    }
  };

  return (
    <Dialog
      open={Boolean(quickViewProduct)}
      onClose={() => setQuickViewProduct(null)}
      title={quickViewProduct ? `Quick view ${quickViewProduct.name}` : 'Quick view'}
      hideHeader
      maxWidthClass="max-w-3xl"
      closedby="any"
    >
      {quickViewProduct && (
        <div className="relative grid grid-cols-1 md:grid-cols-2">
          <button
            type="button"
            aria-label="Close quick view"
            onClick={() => setQuickViewProduct(null)}
            className="absolute right-4 top-4 z-10 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-muted)] shadow-xs transition-colors hover:text-[var(--text-main)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center justify-center bg-[var(--bg-subtle)] p-8">
            <img
              src={quickViewProduct.imageUrl}
              alt={quickViewProduct.name}
              className="max-h-64 w-full object-contain"
            />
          </div>

          <div className="flex flex-col p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>
                {quickViewProduct.brand} · {quickViewProduct.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-[var(--text-main)]">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                {quickViewProduct.rating.toFixed(1)}
              </span>
            </div>

            <h1 className="mt-2 font-display text-xl font-bold text-[var(--text-main)]">
              {quickViewProduct.name}
            </h1>

            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-mono text-xl font-semibold tabular-nums text-[var(--text-main)]">
                {formatPrice(quickViewProduct.price)}
              </span>
              {quickViewProduct.originalPrice && (
                <span className="font-mono text-sm tabular-nums text-[var(--text-muted)] line-through">
                  {formatPrice(quickViewProduct.originalPrice)}
                </span>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
              {quickViewProduct.description}
            </p>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-main)]">
                  Finish: {selectedColor}
                </span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {activeVariant ? `${activeVariant.stock_qty} in stock` : ''}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {quickViewProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    disabled={v.stock_qty === 0}
                    aria-pressed={selectedColor === v.color}
                    onClick={() => setSelectedColor(v.color)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedColor === v.color
                        ? 'border-[var(--brand-solid)] bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--text-main)]/40 disabled:opacity-40'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/40"
                      style={{ backgroundColor: v.hex }}
                      aria-hidden="true"
                    />
                    {v.color}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <QuantitySelector
                value={qty}
                max={Math.max(1, activeVariant?.stock_qty || 1)}
                onChange={setQty}
              />
              <Button
                type="button"
                fullWidth
                disabled={!activeVariant || activeVariant.stock_qty === 0}
                onClick={handleAdd}
              >
                Add to Bag
              </Button>
              <WishlistButton productId={quickViewProduct.id} />
            </div>

            <Link
              to={`/product/${quickViewProduct.id}`}
              onClick={() => setQuickViewProduct(null)}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
            >
              Full specifications &amp; gallery
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </Dialog>
  );
}
