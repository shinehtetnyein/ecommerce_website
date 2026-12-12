import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ShieldCheck, Star } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCarousel } from '../components/ProductCarousel';
import { ProductGallery } from '../components/ProductGallery';
import { ProductGrid } from '../components/ProductGrid';
import { QuantitySelector } from '../../../components/common/QuantitySelector';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { ProductDetailSkeleton } from '../../../components/feedback/LoadingSpinner';
import { Button } from '../../../components/common/AppButton';
import { WishlistButton } from '../../wishlist/components/WishlistButton';
import { useStore } from '../../../hooks/useStore';
import { ProductReviewsSection } from '../../reviews/components/ProductReviewsSection';
import { ProductSpecs } from '../components/ProductSpecs';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { formatPrice } from '../../../utils/format';
import { Product, ProductDetailResponse, ProductReview } from '../../../types';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, addToCart, addToast, recentlyViewedIds, recordRecentlyViewed } = useStore();

  const [data, setData] = useState<ProductDetailResponse | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const addingRef = useRef(false);

  useDocumentTitle(data?.product.name || 'Laptop Specifications');

  const loadProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<ProductDetailResponse>(`/api/products/${id}`);
      setData(res);
      const firstVariant =
        res.product.variants.find((v) => v.stock_qty > 0) || res.product.variants[0];
      setSelectedColor(firstVariant?.color || '');
      setQty(1);
      recordRecentlyViewed(res.product.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product');
    } finally {
      setLoading(false);
    }
  }, [id, recordRecentlyViewed]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    const idsToFetch = recentlyViewedIds.filter((pid) => String(pid) !== String(id));
    if (idsToFetch.length === 0) {
      setRecentProducts([]);
      return;
    }
    apiRequest<{ items: Product[] }>('/api/products?limit=24')
      .then((res) => {
        const mapped = idsToFetch
          .map((rid) => res.items.find((p) => p.id === rid))
          .filter((p): p is Product => Boolean(p));
        setRecentProducts(mapped);
      })
      .catch(() => setRecentProducts([]));
  }, [id, recentlyViewedIds]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <ErrorState message={error || 'Product could not be found.'} onRetry={loadProduct} />
      </div>
    );
  }

  const { product, related, recommended } = data;
  const activeVariant = product.variants.find((v) => v.color === selectedColor);
  const maxAvailable = activeVariant?.stock_qty ?? 0;

  const handleAddToCart = async (goCheckout = false) => {
    if (!goCheckout && addingRef.current) return;
    if (goCheckout) setSubmitting(true);
    else addingRef.current = true;
    try {
      const ok = await addToCart(product.id, selectedColor, qty, false);
      if (ok && goCheckout) {
        if (!user) {
          addToast('Please sign in or create an account to place an order', 'info');
          navigate('/account');
          return;
        }
        navigate('/checkout');
      }
    } finally {
      if (goCheckout) setSubmitting(false);
      else addingRef.current = false;
    }
  };

  const handleSubmitReview = async (input: {
    author: string;
    rating: number;
    title: string;
    comment: string;
  }) => {
    setReviewBusy(true);
    try {
      const res = await apiRequest<{
        review: ProductReview;
        rating: number;
        reviewCount: number;
      }>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              product: { ...prev.product, rating: res.rating, reviewCount: res.reviewCount },
              reviews: [res.review, ...prev.reviews],
            }
          : prev
      );
      addToast('Thank you for your review', 'success');
      return true;
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to submit review', 'error');
      return false;
    } finally {
      setReviewBusy(false);
    }
  };

  const structuredData = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    brand: { '@type': 'Brand', name: product.brand },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: product.price,
      availability:
        product.totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: Math.max(1, product.reviewCount),
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
        <Link to="/" className="hover:text-[var(--text-main)]">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          to={`/shop?category=${encodeURIComponent(product.category)}`}
          className="hover:text-[var(--text-main)]"
        >
          {product.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[var(--text-main)]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:top-24">
            <ProductGallery images={product.gallery} alt={product.name} />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>
                {product.brand} · {product.category}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[var(--text-main)]">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-main)]">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <>
                  <span className="font-mono text-base tabular-nums text-[var(--text-muted)] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-[var(--accent-text)]">
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">{product.description}</p>

            <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-main)]">Finish: {selectedColor}</span>
                <span
                  className={`font-mono tabular-nums ${
                    maxAvailable > 0 ? 'text-[var(--success-text)]' : 'text-[var(--danger-text)]'
                  }`}
                >
                  {maxAvailable > 0 ? `${maxAvailable} units in stock` : 'Out of stock'}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={selectedColor === v.color}
                    onClick={() => {
                      setSelectedColor(v.color);
                      setQty(1);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                      selectedColor === v.color
                        ? 'border-[var(--brand-solid)] bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--text-main)]/40'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-white/40"
                      style={{ backgroundColor: v.hex }}
                      aria-hidden="true"
                    />
                    {v.color}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[var(--border-subtle)] pt-5">
              <div className="flex items-center gap-3">
                <QuantitySelector
                  value={qty}
                  max={Math.max(1, maxAvailable)}
                  onChange={setQty}
                />
                <Button
                  type="button"
                  fullWidth
                  disabled={maxAvailable === 0}
                  onClick={() => handleAddToCart(false)}
                >
                  {maxAvailable === 0 ? 'Out of Stock' : 'Add to Bag'}
                </Button>
                <WishlistButton productId={product.id} />
              </div>

              <Button
                type="button"
                variant="outline"
                fullWidth
                disabled={submitting || maxAvailable === 0}
                onClick={() => handleAddToCart(true)}
              >
                Buy Now
              </Button>
            </div>

            <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)]">
              <p className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[var(--text-main)]" aria-hidden="true" />
                Complimentary standard shipping on orders over $1,000
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--text-main)]" aria-hidden="true" />
                Official hardware warranty &amp; 30-day return guarantee
              </p>
            </div>

            <ProductSpecs specs={product.specs} />
          </div>
        </div>
      </div>

      <ProductReviewsSection
        productId={product.id}
        productName={product.name}
        rating={product.rating}
        reviewCount={product.reviewCount}
        defaultAuthor={user?.name}
        submitting={reviewBusy}
        onSubmitReview={handleSubmitReview}
      />

      {related.length > 0 && (
        <section className="mt-16 border-t border-[var(--border-subtle)] pt-12">
          <h2 className="mb-6 font-display text-2xl font-bold text-[var(--text-main)]">
            Related in {product.category}
          </h2>
          <ProductGrid products={related} columns={3} />
        </section>
      )}

      {recommended.length > 0 && (
        <div className="mt-8 border-t border-[var(--border-subtle)]">
          <ProductCarousel
            title="Recommended Systems"
            subtitle="Frequently paired with studio workstations."
            products={recommended}
          />
        </div>
      )}

      {recentProducts.length > 0 && (
        <div className="border-t border-[var(--border-subtle)]">
          <ProductCarousel title="Recently Viewed" products={recentProducts} />
        </div>
      )}
    </div>
  );
}
