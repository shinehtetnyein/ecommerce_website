import { useRef } from 'react';
import { Eye, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../../hooks/useStore';
import { formatPrice } from '../../../utils/format';
import { Product } from '../../../types';
import { WishlistButton } from '../../wishlist/components/WishlistButton';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, setQuickViewProduct } = useStore();
  const addingRef = useRef(false);

  const defaultVariant =
    product.variants.find((v) => v.stock_qty > 0) || product.variants[0];

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (addingRef.current) return;
    addingRef.current = true;
    try {
      await addToCart(product.id, defaultVariant?.color, 1, false);
    } finally {
      addingRef.current = false;
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(17,24,39,0.09)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)] p-6">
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--text-muted)] opacity-100 transition-all duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-main)] focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {product.discountPercent > 0 && (
          <span className="absolute left-4 top-4 text-xs font-semibold tracking-tight text-[var(--accent-text)]">
            Save {product.discountPercent}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            {product.brand} · {product.category}
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[var(--text-main)]">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link to={`/product/${product.id}`} className="mt-1.5 block">
          <h3 className="font-display text-base font-semibold text-[var(--text-main)] transition-colors group-hover:text-[var(--accent-text)]">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
          {product.specs.processor} · {product.specs.memory}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-base font-semibold tabular-nums text-[var(--text-main)]">
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="font-mono text-xs tabular-nums text-[var(--text-muted)] line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.totalStock === 0}
            onClick={handleQuickAdd}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--brand-solid)] px-3.5 py-2 text-xs font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)] disabled:cursor-not-allowed disabled:bg-[var(--bg-muted)] disabled:text-[var(--text-muted)]"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            {product.totalStock === 0 ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
