import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../lib/api';
import { CartItem } from './CartItem';

export function CartDrawer() {
  const { cart, isCartOpen, setCartOpen } = useStore();
  const remainingForFreeShipping = Math.max(
    0,
    cart.freeShippingThreshold - cart.subtotal
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-[#111827]/40 backdrop-blur-[2px]"
          />

          <motion.aside
            role="dialog"
            aria-label="Shopping bag"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#111827]/8 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#111827]" />
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  Your Bag ({cart.itemCount})
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close bag"
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-2 text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.items.length > 0 && (
              <div className="border-b border-[#111827]/8 bg-[#F9FAFB] px-6 py-3 text-xs text-[#6B7280]">
                {remainingForFreeShipping === 0
                  ? 'Your order qualifies for complimentary standard shipping.'
                  : `Add ${formatPrice(remainingForFreeShipping)} more for complimentary standard shipping.`}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6">
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F4F6] text-[#6B7280]">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <p className="font-display text-base font-semibold text-[#111827]">
                    Your bag is empty
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[#6B7280]">
                    Explore precision-engineered Dell laptops and accessories.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#111827]/8">
                  {cart.items.map((item) => (
                    <CartItem key={item.id} item={item} />
                  ))}
                </div>
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="border-t border-[#111827]/8 bg-[#F9FAFB] px-6 py-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6B7280]">Subtotal</span>
                  <span className="font-mono text-base font-semibold tabular-nums text-[#111827]">
                    {formatPrice(cart.subtotal)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Taxes, promo codes, and delivery options calculated at checkout.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center justify-center rounded-lg border border-[#111827]/15 bg-white px-4 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F4F6]"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937]"
                  >
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
