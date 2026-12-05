import { useCallback, useEffect, useState } from 'react';
import { Check, Cpu, HardDrive, Monitor, ShieldCheck, Star } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCarousel } from '../components/ProductCarousel';
import { ProductGallery } from '../components/ProductGallery';
import { ProductGrid } from '../components/ProductGrid';
import { QuantitySelector } from '../components/QuantitySelector';
import { ErrorState, LoadingSkeleton } from '../components/States';
import { WishlistButton } from '../components/WishlistButton';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatDate, formatPrice } from '../lib/api';
import { Product, ProductReview } from '../types';

interface ProductDetailResponse {
  product: Product;
  reviews: ProductReview[];
  related: Product[];
  recommended: Product[];
}

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    addToCart,
    addToast,
    recentlyViewedIds,
    recordRecentlyViewed,
  } = useStore();

  const [data, setData] = useState<ProductDetailResponse | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Review form state
  const [reviewAuthor, setReviewAuthor] = useState(user?.name || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<ProductDetailResponse>(`/api/products/${id}`);
      setData(res);
      const firstVariant =
        res.product.variants.find((v) => v.stock_qty > 0) ||
        res.product.variants[0];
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
    if (user?.name && !reviewAuthor) setReviewAuthor(user.name);
  }, [user, reviewAuthor]);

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
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSkeleton count={3} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <ErrorState
          message={error || 'Product could not be found.'}
          onRetry={loadProduct}
        />
      </div>
    );
  }

  const { product, reviews, related, recommended } = data;
  const activeVariant = product.variants.find((v) => v.color === selectedColor);
  const maxAvailable = activeVariant?.stock_qty ?? 0;

  const handleAddToCart = async (goCheckout = false) => {
    setSubmitting(true);
    const ok = await addToCart(product.id, selectedColor, qty, !goCheckout);
    setSubmitting(false);
    if (ok && goCheckout) {
      navigate('/checkout');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewBusy(true);
    try {
      const res = await apiRequest<{
        review: ProductReview;
        rating: number;
        reviewCount: number;
      }>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          author: reviewAuthor,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              product: {
                ...prev.product,
                rating: res.rating,
                reviewCount: res.reviewCount,
              },
              reviews: [res.review, ...prev.reviews],
            }
          : prev
      );
      setReviewTitle('');
      setReviewComment('');
      addToast('Thank you for your review', 'success');
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : 'Unable to submit review',
        'error'
      );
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
        product.totalStock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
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

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#6B7280]">
        <Link to="/" className="hover:text-[#111827]">
          Home
        </Link>
        <span>/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-[#111827]">
          {product.category}
        </Link>
        <span>/</span>
        <span className="font-medium text-[#111827]">{product.name}</span>
      </nav>

      {/* Main Contiguous Product Module */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:top-24">
            <ProductGallery images={product.gallery} alt={product.name} />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#111827]/8 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
              <span>
                {product.brand} · {product.category}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[#111827]">
                <Star className="h-3.5 w-3.5 fill-[#111827]" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827]">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-bold tabular-nums text-[#111827]">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <>
                  <span className="font-mono text-base tabular-nums text-[#6B7280] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-[#6366F1]">
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#6B7280]">
              {product.description}
            </p>

            {/* Variants */}
            <div className="mt-6 border-t border-[#111827]/8 pt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827]">
                  Finish: {selectedColor}
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    maxAvailable > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {maxAvailable > 0
                    ? `${maxAvailable} units in stock`
                    : 'Out of stock'}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedColor(v.color);
                      setQty(1);
                    }}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                      selectedColor === v.color
                        ? 'border-[#111827] bg-[#111827] text-white'
                        : 'border-[#111827]/12 bg-white text-[#111827] hover:border-[#111827]/35'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-white/40"
                      style={{ backgroundColor: v.hex }}
                    />
                    {v.color}
                  </button>
                ))}
              </div>
            </div>

            {/* Purchase Actions */}
            <div className="mt-6 space-y-3 border-t border-[#111827]/8 pt-5">
              <div className="flex items-center gap-3">
                <QuantitySelector
                  value={qty}
                  max={Math.max(1, maxAvailable)}
                  onChange={setQty}
                />
                <button
                  type="button"
                  disabled={submitting || maxAvailable === 0}
                  onClick={() => handleAddToCart(false)}
                  className="flex-1 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:bg-[#F3F4F6] disabled:text-[#6B7280]"
                >
                  {maxAvailable === 0
                    ? 'Out of Stock'
                    : submitting
                      ? 'Adding...'
                      : 'Add to Bag'}
                </button>
                <WishlistButton productId={product.id} />
              </div>

              <button
                type="button"
                disabled={submitting || maxAvailable === 0}
                onClick={() => handleAddToCart(true)}
                className="w-full rounded-lg border border-[#111827] bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F9FAFB] disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>

            {/* Assurance List */}
            <div className="mt-6 space-y-2 border-t border-[#111827]/8 pt-5 text-xs text-[#6B7280]">
              <p className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#111827]" />
                Complimentary standard shipping on orders over $1,000
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#111827]" />
                Official hardware warranty &amp; 30-day return guarantee
              </p>
            </div>

            {/* Key Technical Specs */}
            <div className="mt-6 border-t border-[#111827]/8 pt-5">
              <h2 className="font-display text-sm font-semibold text-[#111827]">
                Technical Specifications
              </h2>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-[#6B7280]">
                    <Cpu className="h-3.5 w-3.5" /> Processor
                  </dt>
                  <dd className="text-right font-medium text-[#111827]">
                    {product.specs.processor}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-[#6B7280]">
                    <HardDrive className="h-3.5 w-3.5" /> Memory &amp; Storage
                  </dt>
                  <dd className="text-right font-medium text-[#111827]">
                    {product.specs.memory} · {product.specs.storage}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 text-[#6B7280]">
                    <Monitor className="h-3.5 w-3.5" /> Display
                  </dt>
                  <dd className="text-right font-medium text-[#111827]">
                    {product.specs.display}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[#6B7280]">Graphics</dt>
                  <dd className="text-right font-medium text-[#111827]">
                    {product.specs.graphics}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[#6B7280]">Weight</dt>
                  <dd className="text-right font-mono font-medium text-[#111827]">
                    {product.specs.weight}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <section className="mt-16 border-t border-[#111827]/8 pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold text-[#111827]">
              Customer Reviews
            </h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              Average {product.rating.toFixed(1)} out of 5 across {product.reviewCount} verified reviews.
            </p>

            <form
              onSubmit={handleSubmitReview}
              className="mt-6 space-y-4 rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-6"
            >
              <h3 className="font-display text-sm font-semibold text-[#111827]">
                Write a Review
              </h3>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-lg border border-[#111827]/12 bg-white px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Rating
                </label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#111827]/12 bg-white px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                >
                  <option value={5}>5 Stars — Exceptional</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Solid</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Needs Improvement</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summary of your experience"
                  className="w-full rounded-lg border border-[#111827]/12 bg-white px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Review
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share build quality, thermals, or display feedback..."
                  className="w-full rounded-lg border border-[#111827]/12 bg-white px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={reviewBusy}
                className="w-full rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
              >
                {reviewBusy ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-8 text-center text-sm text-[#6B7280]">
                No reviews yet. Be the first to review {product.name}.
              </div>
            ) : (
              reviews.map((r) => (
                <article
                  key={r.id}
                  className="rounded-2xl border border-[#111827]/8 bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                      <span className="font-semibold text-[#111827]">{r.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(r.createdAt)}</span>
                      {r.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#6366F1]">Verified Buyer</span>
                        </>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#111827]">
                      <Star className="h-3.5 w-3.5 fill-[#111827]" />
                      {r.rating}.0
                    </span>
                  </div>
                  <h4 className="mt-2 font-display text-sm font-semibold text-[#111827]">
                    {r.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6B7280]">
                    {r.comment}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-[#111827]/8 pt-12">
          <h2 className="mb-6 font-display text-2xl font-bold text-[#111827]">
            Related in {product.category}
          </h2>
          <ProductGrid products={related} columns={3} />
        </section>
      )}

      {/* Recommended & Recently Viewed */}
      {recommended.length > 0 && (
        <div className="mt-8 border-t border-[#111827]/8">
          <ProductCarousel
            title="Recommended Systems"
            subtitle="Frequently paired with studio workstations."
            products={recommended}
          />
        </div>
      )}

      {recentProducts.length > 0 && (
        <div className="border-t border-[#111827]/8">
          <ProductCarousel title="Recently Viewed" products={recentProducts} />
        </div>
      )}
    </div>
  );
}
