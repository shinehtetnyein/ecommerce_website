import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#111827]/8 bg-[#F9FAFB] text-[#111827]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div>
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-[#111827]"
            >
              Vanguard Atelier
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#6B7280]">
              Precision-engineered Dell XPS, Alienware, Latitude, and Inspiron laptops curated for creators, teams, and modern studios.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-[#111827]">
              Collections
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6B7280]">
              <li>
                <Link to="/shop?category=Ultrabooks" className="hover:text-[#111827]">
                  XPS Ultrabooks
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Gaming" className="hover:text-[#111827]">
                  Alienware Gaming
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Business" className="hover:text-[#111827]">
                  Latitude Business
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Everyday" className="hover:text-[#111827]">
                  Inspiron Everyday
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-[#111827]">
              Customer Care
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6B7280]">
              <li>
                <Link to="/orders/track" className="hover:text-[#111827]">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[#111827]">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[#111827]">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#111827]">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-[#111827]">
              Company &amp; Store Ops
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#6B7280]">
              <li>
                <Link to="/about" className="hover:text-[#111827]">
                  About Vanguard Atelier
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=new" className="hover:text-[#111827]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=bestseller" className="hover:text-[#111827]">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#111827]">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#111827]/8 pt-8 text-xs text-[#6B7280] sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Vanguard Atelier. All rights reserved.</p>
          <p>Complimentary standard shipping on orders over $1,000 · 30-day hardware returns</p>
        </div>
      </div>
    </footer>
  );
}
