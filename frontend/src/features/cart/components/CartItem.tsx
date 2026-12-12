import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../../hooks/useStore';
import { formatPrice } from '../../../utils/format';
import { CartItem as CartItemType } from '../../../types';
import { QuantitySelector } from '../../../components/common/QuantitySelector';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';

export function CartItem({ item }: { item: CartItemType }) {
  const { updateCartQty, removeCartItem, setCartOpen } = useStore();
  const [updatingQty, setUpdatingQty] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  const handleQtyChange = async (qty: number) => {
    setUpdatingQty(true);
    try {
      await updateCartQty(item.id, qty);
    } finally {
      setUpdatingQty(false);
    }
  };

  const handleConfirmRemove = async () => {
    setRemoving(true);
    try {
      await removeCartItem(item.id);
      setConfirmOpen(false);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="flex gap-4 py-4">
      <Link
        to={`/product/${item.product_id}`}
        onClick={() => setCartOpen(false)}
        className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2"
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
              className="block truncate font-display text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent-text)]"
            >
              {item.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--border-strong)]"
                style={{ backgroundColor: item.hex }}
                aria-hidden="true"
              />
              {item.color} · {formatPrice(item.unitPrice)} each
            </p>
          </div>
          <button
            type="button"
            aria-label={`Remove ${item.name} from bag`}
            onClick={() => setConfirmOpen(true)}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--danger-text)]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QuantitySelector
              compact
              value={item.qty}
              max={Math.max(1, item.maxStock)}
              onChange={handleQtyChange}
            />
            {updatingQty && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--text-muted)]" aria-label="Updating quantity" />
            )}
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-main)]">
            {formatPrice(item.lineTotal)}
          </span>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Remove item from bag?"
        description={`Remove "${item.name}" (${item.color}) from your shopping bag?`}
        confirmLabel="Remove"
        tone="danger"
        loading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
