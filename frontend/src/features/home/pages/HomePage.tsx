import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryCard } from '../../categories/components/CategoryCard';
import { HeroBanner } from '../components/HeroBanner';
import { ProductGrid } from '../../products/components/ProductGrid';
import { SmoothContent } from '../../../components/common/SmoothContent';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { LoadingSkeleton } from '../../../components/feedback/LoadingSpinner';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { Product } from '../../../types';

type CollectionTab = 'bestseller' | 'new' | 'trending' | 'recommended';

const TABS: Array<{ key: CollectionTab; label: string }> = [
  { key: 'bestseller', label: 'Best Sellers' },
  { key: 'new', label: 'New Arrivals' },
  { key: 'trending', label: 'Trending' },
  { key: 'recommended', label: 'Recommended' },
];

const FEATURED_CATEGORIES = [
  {
    name: 'Ultrabooks',
    description: 'Featherweight CNC aluminum XPS systems with 3.2K OLED displays.',
    imageUrl: '/images/img/dell/notebook_xps.png',
    to: '/shop?category=Ultrabooks',
  },
  {
    name: 'Gaming',
    description: 'High-refresh Alienware hardware powered by GeForce RTX graphics.',
    imageUrl: '/images/img/dell/Alienware.png',
    to: '/shop?category=Gaming',
  },
  {
    name: 'Business',
    description: 'Intel vPro Latitude notebooks engineered for enterprise reliability.',
    imageUrl: '/images/img/dell/notebook_5540.png',
    to: '/shop?category=Business',
  },
  {
    name: 'Everyday',
    description: 'Balanced Inspiron 14 and 16 studios for work and everyday craft.',
    imageUrl: '/images/img/dell/Inspiron16.png',
    to: '/shop?category=Everyday',
  },
];

export function HomePage() {
  useDocumentTitle('Precision Laptops & Computing Store');
  const [activeTab, setActiveTab] = useState<CollectionTab>('bestseller');
  const [displayedTab, setDisplayedTab] = useState<CollectionTab>('bestseller');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const loadCollection = useCallback(async (tab: CollectionTab, signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ items: Product[] }>(
        `/api/products?collection=${tab}&limit=6`,
        { signal }
      );
      setProducts(data.items);
      setDisplayedTab(tab);
      setHasLoaded(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to load products');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCollection(activeTab, controller.signal);
    return () => controller.abort();
  }, [activeTab, loadCollection]);

  const handleTabKeyDown = (index: number, e: React.KeyboardEvent) => {
    let nextIndex = index;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = TABS.length - 1;
    else return;

    e.preventDefault();
    setActiveTab(TABS[nextIndex].key);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div>
      <HeroBanner />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-main)] sm:text-3xl">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Purpose-built architectures across every workflow.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent-text)]"
          >
            View All Laptops
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_CATEGORIES.map((cat) => (
            <CategoryCard key={cat.name} {...cat} />
          ))}
        </div>
      </section>

      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text-main)] sm:text-3xl">
                Featured Systems
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Curated configurations backed by live studio inventory.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Product collections"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            >
              {TABS.map((tab, idx) => {
                const selected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    role="tab"
                    id={`collection-tab-${tab.key}`}
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(idx, e)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div role="tabpanel" aria-labelledby={`collection-tab-${activeTab}`}>
            {!hasLoaded && loading ? (
              <LoadingSkeleton count={3} />
            ) : error ? (
              <ErrorState message={error} onRetry={() => loadCollection(activeTab)} />
            ) : (
              <SmoothContent transitionKey={displayedTab} busy={loading}>
                <ProductGrid products={products} columns={3} />
              </SmoothContent>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl bg-[#111827] p-8 text-white sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#A5B4FC]">
              Seasonal Studio Offer
            </p>
            <h2 className="mt-3 max-w-xl font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Save 10% on flagship configurations over $1,000.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#D1D5DB]">
              Apply promo code <span className="font-mono font-semibold text-white">STUDIO10</span> at checkout to unlock 10% savings plus complimentary standard delivery across XPS, Alienware, and Latitude models.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                to="/shop?sort=bestselling"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6]"
              >
                Shop Best Sellers
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/orders/track"
                className="inline-flex items-center rounded-xl border border-white/25 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                Track Existing Order
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center lg:col-span-5">
            <img
              src="/images/img/dell/Alienware/Alienware_1.png"
              alt="Alienware Flagship System"
              loading="lazy"
              className="max-h-72 w-full object-contain"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
