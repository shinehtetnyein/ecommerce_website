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
      className={`inline-flex items-center justify-center rounded-full border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#6366F1] ${
        size === 'sm' ? 'h-9 w-9' : 'h-10 w-10'
      } ${
        active
          ? 'border-[#6366F1] bg-[#6366F1]/10 text-[#6366F1]'
          : 'border-[#111827]/10 bg-white/90 text-[#6B7280] hover:border-[#111827]/25 hover:text-[#111827]'
      }`}
    >
      <Heart className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
    </button>
  );
}
