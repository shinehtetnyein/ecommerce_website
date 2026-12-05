import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/api';
import { QuantitySelector } from './QuantitySelector';
import { WishlistButton } from './WishlistButton';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);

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
    if (!quickViewProduct) return;
    setSubmitting(true);
    const ok = await addToCart(quickViewProduct.id, selectedColor, qty, true);
    setSubmitting(false);
    if (ok) setQuickViewProduct(null);
  };

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickViewProduct(null)}
            className="fixed inset-0 bg-[#111827]/45 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-label={`Quick view ${quickViewProduct.name}`}
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-2"
          >
            <button
              type="button"
              aria-label="Close quick view"
              onClick={() => setQuickViewProduct(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-white p-2 text-[#6B7280] shadow-xs hover:text-[#111827]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-center bg-[#F9FAFB] p-8">
              <img
                src={quickViewProduct.imageUrl}
                alt={quickViewProduct.name}
                className="max-h-64 w-full object-contain"
              />
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                <span>
                  {quickViewProduct.brand} · {quickViewProduct.category}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono text-[#111827]">
                  <Star className="h-3.5 w-3.5 fill-[#111827]" />
                  {quickViewProduct.rating.toFixed(1)}
                </span>
              </div>

              <h3 className="mt-2 font-display text-xl font-bold text-[#111827]">
                {quickViewProduct.name}
              </h3>

              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-mono text-xl font-semibold tabular-nums text-[#111827]">
                  {formatPrice(quickViewProduct.price)}
                </span>
                {quickViewProduct.originalPrice && (
                  <span className="font-mono text-sm tabular-nums text-[#6B7280] line-through">
                    {formatPrice(quickViewProduct.originalPrice)}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">
                {quickViewProduct.description}
              </p>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111827]">
                    Finish: {selectedColor}
                  </span>
                  <span className="font-mono tabular-nums text-[#6B7280]">
                    {activeVariant ? `${activeVariant.stock_qty} in stock` : ''}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {quickViewProduct.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock_qty === 0}
                      onClick={() => setSelectedColor(v.color)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selectedColor === v.color
                          ? 'border-[#111827] bg-[#111827] text-white'
                          : 'border-[#111827]/12 bg-white text-[#111827] hover:border-[#111827]/35 disabled:opacity-40'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: v.hex }}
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
                <button
                  type="button"
                  disabled={submitting || !activeVariant || activeVariant.stock_qty === 0}
                  onClick={handleAdd}
                  className="flex-1 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:bg-[#F3F4F6] disabled:text-[#6B7280]"
                >
                  {submitting ? 'Adding...' : 'Add to Bag'}
                </button>
                <WishlistButton productId={quickViewProduct.id} />
              </div>

              <Link
                to={`/product/${quickViewProduct.id}`}
                onClick={() => setQuickViewProduct(null)}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#6366F1] hover:underline"
              >
                Full specifications &amp; gallery
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
