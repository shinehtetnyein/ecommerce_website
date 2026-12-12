import { useEffect, useRef, useState } from 'react';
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
import { useStore } from '../../hooks/useStore';
import { ThemeToggle } from '../common/ThemeToggle';

const CATEGORIES = [
  { name: 'Ultrabooks', desc: 'XPS OLED precision notebooks', to: '/shop?category=Ultrabooks' },
  { name: 'Gaming', desc: 'Alienware high-refresh rigs', to: '/shop?category=Gaming' },
  { name: 'Business', desc: 'Latitude enterprise fleet', to: '/shop?category=Business' },
  { name: 'Everyday', desc: 'Inspiron studio & study laptops', to: '/shop?category=Everyday' },
];

export function Header() {
  const { user, cart, wishlistIds, setCartOpen, setSearchOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
      isActive
        ? 'text-[var(--text-main)] font-semibold'
        : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
    }`;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (categoriesOpen) setCategoriesOpen(false);
        if (mobileOpen) setMobileOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (
        categoriesOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setCategoriesOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [categoriesOpen, mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[var(--text-main)]"
        >
          Vanguard Atelier
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>

          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setCategoriesOpen(true)}
            onMouseLeave={() => setCategoriesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((v) => !v)}
              aria-expanded={categoriesOpen}
              aria-haspopup="menu"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setCategoriesOpen(true);
                  window.requestAnimationFrame(() => {
                    dropdownRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
                  });
                }
              }}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-main)]"
            >
              Categories
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {categoriesOpen && (
              <div className="absolute left-0 top-full pt-2">
                <div
                  role="menu"
                  aria-label="Product categories"
                  className="w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-xl"
                >
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setCategoriesOpen(false);
                        navigate(c.to);
                      }}
                      className="flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                    >
                      <span className="text-sm font-semibold text-[var(--text-main)]">
                        {c.name}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">{c.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/shop?collection=new"
            className="shrink-0 whitespace-nowrap text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-main)]"
          >
            New Arrivals
          </Link>
          <Link
            to="/shop?collection=bestseller"
            className="shrink-0 whitespace-nowrap text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-main)]"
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Open search (shortcut /)"
            onClick={() => setSearchOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-main)] transition-colors hover:bg-[var(--bg-muted)]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          <ThemeToggle />

          <Link
            to="/wishlist"
            aria-label={`Wishlist (${wishlistIds.length} saved)`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-main)] transition-colors hover:bg-[var(--bg-muted)]"
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            {wishlistIds.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4F46E5] px-1 font-mono text-[10px] font-semibold tabular-nums text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/account"
            aria-label={user ? 'Customer account' : 'Sign in'}
            className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-muted)] sm:inline-flex"
          >
            <UserIcon className="h-4 w-4" aria-hidden="true" />
            <span>{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </Link>

          <button
            type="button"
            aria-label={`Open shopping bag (${cart.itemCount} items)`}
            onClick={() => setCartOpen(true)}
            className="relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--brand-solid)] px-3.5 text-sm font-medium text-[var(--brand-solid-text)] transition-colors hover:bg-[var(--brand-solid-hover)]"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs tabular-nums">{cart.itemCount}</span>
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-main)] hover:bg-[var(--bg-muted)] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          ref={mobileMenuRef}
          aria-label="Mobile"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 lg:hidden"
        >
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
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

export const Navbar = Header;
