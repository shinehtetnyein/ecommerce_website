import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-main)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-[var(--text-main)]"
            >
              Vanguard Atelier
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[var(--text-muted)]">
              Precision-engineered Dell XPS, Alienware, Latitude, and Inspiron laptops curated for creators, teams, and modern studios.
            </p>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--text-main)]">
              Collections
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link to="/shop?category=Ultrabooks" className="hover:text-[var(--text-main)]">
                  XPS Ultrabooks
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Gaming" className="hover:text-[var(--text-main)]">
                  Alienware Gaming
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Business" className="hover:text-[var(--text-main)]">
                  Latitude Business
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Everyday" className="hover:text-[var(--text-main)]">
                  Inspiron Everyday
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--text-main)]">
              Customer Care
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link to="/orders/track" className="hover:text-[var(--text-main)]">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[var(--text-main)]">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[var(--text-main)]">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[var(--text-main)]">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--text-main)]">
              Company &amp; Store Ops
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link to="/about" className="hover:text-[var(--text-main)]">
                  About Vanguard Atelier
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=new" className="hover:text-[var(--text-main)]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=bestseller" className="hover:text-[var(--text-main)]">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[var(--text-main)]">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-8 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Vanguard Atelier. All rights reserved.</p>
          <p>Complimentary standard shipping on orders over $1,000 · 30-day hardware returns</p>
        </div>
      </div>
    </footer>
  );
}
