import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryCard } from '../components/CategoryCard';
import { HeroBanner } from '../components/HeroBanner';
import { ProductGrid } from '../components/ProductGrid';
import { ErrorState, LoadingSkeleton } from '../components/States';
import { apiRequest } from '../lib/api';
import { Product } from '../types';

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
  const [activeTab, setActiveTab] = useState<CollectionTab>('bestseller');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCollection = async (tab: CollectionTab) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ items: Product[] }>(
        `/api/products?collection=${tab}&limit=6`
      );
      setProducts(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollection(activeTab);
  }, [activeTab]);

  return (
    <div>
      <HeroBanner />

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              Purpose-built architectures across every workflow.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] hover:text-[#6366F1]"
          >
            View All Laptops
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_CATEGORIES.map((cat) => (
            <CategoryCard key={cat.name} {...cat} />
          ))}
        </div>
      </section>

      {/* Featured Products (Tabbed Showcase) */}
      <section className="border-y border-[#111827]/8 bg-[#F9FAFB]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
                Featured Systems
              </h2>
              <p className="mt-1 text-sm text-[#6B7280]">
                Curated configurations backed by live studio inventory.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Product collections"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-[#111827]/8 bg-white p-1"
            >
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.key
                      ? 'bg-[#111827] text-white'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => loadCollection(activeTab)} />
          ) : (
            <ProductGrid products={products} columns={3} />
          )}
        </div>
      </section>

      {/* Promotional / Editorial Offer Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl bg-[#111827] p-8 text-white sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#6366F1]">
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
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6]"
              >
                Shop Best Sellers
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/orders/track"
                className="inline-flex items-center rounded-lg border border-white/20 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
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
