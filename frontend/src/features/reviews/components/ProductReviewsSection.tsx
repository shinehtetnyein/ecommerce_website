import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Star } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorMessage';
import { Button } from '../../../components/common/AppButton';
import { FormField, SelectInput, TextArea, TextInput } from '../../../components/common/AppInput';
import { useIntersectionObserver } from '../../../hooks/useIntersectionObserver';
import { apiRequest } from '../../../services/api/axiosInstance';
import { formatDate } from '../../../utils/format';
import { focusFirstInvalidControl } from '../../../utils/validation';
import type { ProductReview, ProductReviewsResponse } from '../../../types';

interface ProductReviewsSectionProps {
  productId: number;
  productName: string;
  rating: number;
  reviewCount: number;
  defaultAuthor?: string;
  submitting: boolean;
  onSubmitReview: (input: {
    author: string;
    rating: number;
    title: string;
    comment: string;
  }) => Promise<boolean>;
}

const REVIEWS_PER_PAGE = 4;

export function ProductReviewsSection({
  productId,
  productName,
  rating,
  reviewCount,
  defaultAuthor = '',
  submitting,
  onSubmitReview,
}: ProductReviewsSectionProps) {
  const [author, setAuthor] = useState(defaultAuthor);
  const [reviewRating, setReviewRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reviewsError, setReviewsError] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [ratingFilter, setRatingFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const formRef = useRef<HTMLFormElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (defaultAuthor && !author) {
      setAuthor(defaultAuthor);
    }
  }, [defaultAuthor, author]);

  const fetchReviews = useCallback(
    async (targetPage: number, append: boolean, signal?: AbortSignal) => {
      if (append) setLoadingMore(true);
      else setReviewsLoading(true);
      setReviewsError('');

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(REVIEWS_PER_PAGE),
          sort: sortOrder,
        });
        if (ratingFilter !== 'all') params.set('rating', ratingFilter);

        const data = await apiRequest<ProductReviewsResponse>(
          `/api/products/${productId}/reviews?${params.toString()}`,
          { signal }
        );
        setReviews((prev) => {
          if (!append) return data.reviews;
          const seen = new Set(prev.map((r) => r.id));
          return [...prev, ...data.reviews.filter((r) => !seen.has(r.id))];
        });
        setPage(data.pagination.currentPage);
        setHasMore(data.pagination.hasMore);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setReviewsError(err instanceof Error ? err.message : 'Unable to load reviews');
      } finally {
        if (!signal?.aborted) {
          setReviewsLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [productId, ratingFilter, sortOrder]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchReviews(1, false, controller.signal);
    return () => controller.abort();
  }, [fetchReviews]);

  useIntersectionObserver(
    loadMoreRef,
    () => {
      if (hasMore && !reviewsLoading && !loadingMore) {
        fetchReviews(page + 1, true);
      }
    },
    hasMore && !reviewsLoading && !loadingMore
  );

  const rawErrors = {
    author: author.trim().length < 2 ? 'Enter your name (at least 2 characters).' : '',
    title: title.trim().length < 3 ? 'Enter a review headline (at least 3 characters).' : '',
    comment: comment.trim().length < 10 ? 'Please write at least 10 characters.' : '',
  };

  const getFieldError = (name: keyof typeof rawErrors) =>
    submitAttempted || touched[name] ? rawErrors[name] : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (rawErrors.author || rawErrors.title || rawErrors.comment) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }

    const ok = await onSubmitReview({
      author: author.trim(),
      rating: reviewRating,
      title: title.trim(),
      comment: comment.trim(),
    });
    if (ok) {
      setTitle('');
      setComment('');
      setTouched({});
      setSubmitAttempted(false);
      await fetchReviews(1, false);
    }
  };

  return (
    <section className="mt-16 border-t border-[var(--border-subtle)] pt-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl font-bold text-[var(--text-main)]">
            Customer Reviews
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Average {rating.toFixed(1)} out of 5 across {reviewCount} verified reviews.
          </p>

          <form
            ref={formRef}
            noValidate
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6"
          >
            <h3 className="font-display text-sm font-semibold text-[var(--text-main)]">
              Write a Review
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Fields marked * are required.
            </p>

            <FormField label="Your Name" required error={getFieldError('author')}>
              {(props) => (
                <TextInput
                  {...props}
                  type="text"
                  autoComplete="name"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, author: true }))}
                  placeholder="Alex Morgan"
                />
              )}
            </FormField>

            <FormField label="Rating">
              {(props) => (
                <SelectInput
                  {...props}
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                >
                  <option value={5}>5 Stars — Exceptional</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Solid</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Needs Improvement</option>
                </SelectInput>
              )}
            </FormField>

            <FormField
              label="Headline"
              hint="Summarize your experience in a few words."
              required
              error={getFieldError('title')}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
                  placeholder="Sharp OLED display and silent thermals"
                />
              )}
            </FormField>

            <FormField
              label="Review"
              hint="Minimum 10 characters."
              required
              error={getFieldError('comment')}
            >
              {(props) => (
                <TextArea
                  {...props}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, comment: true }))}
                  placeholder="Share build quality, thermals, or display feedback..."
                />
              )}
            </FormField>

            <Button type="submit" fullWidth loading={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="review-rating-filter" className="text-xs font-medium text-[var(--text-muted)]">
                Filter:
              </label>
              <select
                id="review-rating-filter"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars Only</option>
                <option value="4">4 Stars Only</option>
                <option value="3">3 Stars Only</option>
                <option value="2">2 Stars Only</option>
                <option value="1">1 Star Only</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="review-sort-order" className="text-xs font-medium text-[var(--text-muted)]">
                Sort:
              </label>
              <select
                id="review-sort-order"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
              >
                <option value="newest">Most Recent</option>
                <option value="highest">Highest Rating</option>
                <option value="lowest">Lowest Rating</option>
              </select>
            </div>
          </div>

          {reviewsLoading ? (
            <div role="status" aria-label="Loading reviews" className="space-y-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                />
              ))}
            </div>
          ) : reviewsError ? (
            <ErrorState message={reviewsError} onRetry={() => fetchReviews(1, false)} />
          ) : reviews.length === 0 ? (
            <EmptyState
              title={ratingFilter === 'all' ? 'No reviews yet' : `No ${ratingFilter}-star reviews yet`}
              description={
                ratingFilter === 'all'
                  ? `Be the first to review ${productName}.`
                  : 'Clear the rating filter to view all reviews.'
              }
              actionLabel={ratingFilter !== 'all' ? 'Show All Reviews' : undefined}
              onAction={ratingFilter !== 'all' ? () => setRatingFilter('all') : undefined}
            />
          ) : (
            <>
              <div className="space-y-4">
                {reviews.map((r) => (
                  <article
                    key={r.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                        <span className="font-semibold text-[var(--text-main)]">{r.author}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(r.createdAt)}</span>
                        {r.verified && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--accent-text)]">Verified Buyer</span>
                          </>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--text-main)]">
                        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        {r.rating}.0
                      </span>
                    </div>
                    <h4 className="mt-2 font-display text-sm font-semibold text-[var(--text-main)]">
                      {r.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {r.comment}
                    </p>
                  </article>
                ))}
              </div>

              {hasMore && (
                <div ref={loadMoreRef} className="pt-2 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => fetchReviews(page + 1, true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
                  >
                    {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    {loadingMore ? 'Loading more reviews...' : 'Load More Reviews'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
