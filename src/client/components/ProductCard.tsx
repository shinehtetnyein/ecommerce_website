import { useState } from 'react';
import { Eye, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/api';
import { Product } from '../types';
import { WishlistButton } from './WishlistButton';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, setQuickViewProduct } = useStore();
  const [adding, setAdding] = useState(false);

  const defaultVariant =
    product.variants.find((v) => v.stock_qty > 0) || product.variants[0];

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAdding(true);
    await addToCart(product.id, defaultVariant?.color, 1, true);
    setAdding(false);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#111827]/8 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(17,24,39,0.07)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F9FAFB] p-6">
        <Link
          to={`/product/${product.id}`}
          className="flex h-full w-full items-center justify-center"
        >
          <img
            src={product.imageUrl}
            alt={`${product.brand} ${product.name}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <WishlistButton productId={product.id} size="sm" />
          <button
            type="button"
            aria-label={`Quick view ${product.name}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111827]/10 bg-white/90 text-[#6B7280] opacity-100 transition-all duration-150 hover:border-[#111827]/25 hover:text-[#111827] lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#6366F1]"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {product.discountPercent > 0 && (
          <span className="absolute left-4 top-4 text-xs font-semibold tracking-tight text-[#6366F1]">
            Save {product.discountPercent}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>
            {product.brand} · {product.category}
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#111827]">
            <Star className="h-3.5 w-3.5 fill-[#111827] text-[#111827]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link to={`/product/${product.id}`} className="mt-1.5 block">
          <h3 className="font-display text-base font-semibold text-[#111827] transition-colors group-hover:text-[#6366F1]">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1 line-clamp-1 text-xs text-[#6B7280]">
          {product.specs.processor} · {product.specs.memory}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-base font-semibold tabular-nums text-[#111827]">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="font-mono text-xs tabular-nums text-[#6B7280] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={adding || product.totalStock === 0}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:bg-[#F3F4F6] disabled:text-[#6B7280] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {product.totalStock === 0 ? 'Sold Out' : adding ? 'Adding...' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
