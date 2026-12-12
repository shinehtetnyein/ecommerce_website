import { ArrowRight, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../../hooks/useStore';
import { formatPrice } from '../../../utils/format';
import { CartItem } from './CartItem';
import { Dialog } from '../../../components/common/Dialog';

export function CartDrawer() {
  const { user, cart, isCartOpen, setCartOpen } = useStore();
  const remainingForFreeShipping = Math.max(
    0,
    cart.freeShippingThreshold - cart.subtotal
  );

  return (
    <Dialog
      open={isCartOpen}
      onClose={() => setCartOpen(false)}
      title={`Your Bag (${cart.itemCount})`}
      variant="drawer-right"
      closedby="any"
    >
      <div className="flex min-h-full flex-col">
        {cart.items.length > 0 && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-3 text-xs text-[var(--text-muted)]">
            {remainingForFreeShipping === 0
              ? 'Your order qualifies for complimentary standard shipping.'
              : `Add ${formatPrice(remainingForFreeShipping)} more for complimentary standard shipping.`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6">
          {cart.items.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-display text-base font-semibold text-[var(--text-main)]">
                Your bag is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-[var(--text-muted)]">
                Explore precision-engineered Dell laptops and accessories.
              </p>
              <Link
                to="/shop"
                onClick={() => setCartOpen(false)}
                className="mt-6 rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {cart.items.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-muted)]">Subtotal</span>
              <span className="font-mono text-base font-semibold tabular-nums text-[var(--text-main)]">
                {formatPrice(cart.subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Taxes, promo codes, and delivery options calculated at checkout.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-muted)]"
              >
                View Bag
              </Link>
              <Link
                to={user ? '/checkout' : '/account'}
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-solid)] px-4 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)]"
              >
                {user ? 'Checkout' : 'Sign In to Checkout'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
