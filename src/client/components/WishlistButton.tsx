import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function WishlistButton({
  productId,
  size = 'md',
}: {
  productId: number;
  size?: 'sm' | 'md';
}) {
  const { wishlistIds, toggleWishlist } = useStore();
  const active = wishlistIds.includes(productId);

  return (
    <button
      type="button"
      aria-label={active ? 'Remove from wishlist' : 'Save to wishlist'}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleWishlist(productId);
      }}
      className={`inline-flex items-center justify-center rounded-full border transition-all duration-150 ${
        size === 'sm' ? 'h-9 w-9' : 'h-10 w-10'
      } ${
        active
          ? 'border-[#4F46E5] bg-[#6366F1]/12 text-[var(--accent-text)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]'
      }`}
    >
      <Heart className={`h-4 w-4 ${active ? 'fill-current' : ''}`} aria-hidden="true" />
    </button>
  );
}
