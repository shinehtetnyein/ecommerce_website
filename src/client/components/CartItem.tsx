import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/api';
import { CartItem as CartItemType } from '../types';
import { QuantitySelector } from './QuantitySelector';

export function CartItem({ item }: { item: CartItemType }) {
  const { updateCartQty, removeCartItem, setCartOpen } = useStore();

  return (
    <div className="flex gap-4 py-4">
      <Link
        to={`/product/${item.product_id}`}
        onClick={() => setCartOpen(false)}
        className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#111827]/8 bg-[#F9FAFB] p-2"
      >
        <img
          src={item.imageUrl}
          alt={item.name}
          className="h-full w-full object-contain"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/product/${item.product_id}`}
              onClick={() => setCartOpen(false)}
              className="block truncate font-display text-sm font-semibold text-[#111827] hover:text-[#6366F1]"
            >
              {item.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6B7280]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-[#111827]/15"
                style={{ backgroundColor: item.hex }}
              />
              {item.color} · {formatPrice(item.unitPrice)} each
            </p>
          </div>
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            onClick={() => removeCartItem(item.id)}
            className="rounded-md p-1 text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <QuantitySelector
            compact
            value={item.qty}
            max={Math.max(1, item.maxStock)}
            onChange={(qty) => updateCartQty(item.id, qty)}
          />
          <span className="font-mono text-sm font-semibold tabular-nums text-[#111827]">
            {formatPrice(item.lineTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
