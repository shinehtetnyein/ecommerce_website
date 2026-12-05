import { useState } from 'react';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

const CATEGORIES = [
  { name: 'Ultrabooks', desc: 'XPS OLED precision notebooks', to: '/shop?category=Ultrabooks' },
  { name: 'Gaming', desc: 'Alienware high-refresh rigs', to: '/shop?category=Gaming' },
  { name: 'Business', desc: 'Latitude enterprise fleet', to: '/shop?category=Business' },
  { name: 'Everyday', desc: 'Inspiron studio & study laptops', to: '/shop?category=Everyday' },
];

export function Navbar() {
  const { user, cart, wishlistIds, setCartOpen, setSearchOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
      isActive ? 'text-[#111827]' : 'text-[#6B7280] hover:text-[#111827]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#111827]/8 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
        >
          Vanguard Atelier
        </Link>

        {/* Zone 2: Navigation links */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>

          <div
            className="relative"
            onMouseEnter={() => setCategoriesOpen(true)}
            onMouseLeave={() => setCategoriesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((v) => !v)}
              aria-expanded={categoriesOpen}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#111827]"
            >
              Categories
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {categoriesOpen && (
              <div className="absolute left-0 top-full pt-2">
                <div className="w-72 rounded-2xl border border-[#111827]/8 bg-white p-2 shadow-xl">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setCategoriesOpen(false);
                        navigate(c.to);
                      }}
                      className="flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F9FAFB]"
                    >
                      <span className="text-sm font-semibold text-[#111827]">
                        {c.name}
                      </span>
                      <span className="text-xs text-[#6B7280]">{c.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/shop?collection=new"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#111827]"
          >
            New Arrivals
          </Link>
          <Link
            to="/shop?collection=bestseller"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#6B7280] transition-colors hover:text-[#111827]"
          >
            Best Sellers
          </Link>
          <NavLink to="/about" className={navLinkClass}>
            About Us
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </nav>

        {/* Zone 3: Utility actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            aria-label="Open search"
            onClick={() => setSearchOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#111827] transition-colors hover:bg-[#F3F4F6]"
          >
            <Search className="h-4 w-4" />
          </button>

          <Link
            to={user ? '/account?tab=wishlist' : '/account?tab=wishlist'}
            aria-label="Wishlist"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#111827] transition-colors hover:bg-[#F3F4F6]"
          >
            <Heart className="h-4 w-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#6366F1] px-1 font-mono text-[10px] font-semibold tabular-nums text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/account"
            aria-label={user ? 'Customer account' : 'Sign in'}
            className="hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F3F4F6] sm:inline-flex whitespace-nowrap shrink-0"
          >
            <UserIcon className="h-4 w-4" />
            <span>{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </Link>

          <button
            type="button"
            aria-label="Open shopping bag"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-lg bg-[#111827] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="font-mono text-xs tabular-nums">{cart.itemCount}</span>
          </button>

          <button
            type="button"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#111827] hover:bg-[#F3F4F6] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="border-t border-[#111827]/8 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-1">
            {[
              { label: 'Home', to: '/' },
              { label: 'Shop All', to: '/shop' },
              { label: 'Ultrabooks', to: '/shop?category=Ultrabooks' },
              { label: 'Gaming', to: '/shop?category=Gaming' },
              { label: 'Business', to: '/shop?category=Business' },
              { label: 'New Arrivals', to: '/shop?collection=new' },
              { label: 'Best Sellers', to: '/shop?collection=bestseller' },
              { label: 'Track Order', to: '/orders/track' },
              { label: 'About Us', to: '/about' },
              { label: 'Contact', to: '/contact' },
              { label: user ? `Account (${user.name})` : 'Account / Sign In', to: '/account' },
            ].map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
