import type {
  ProductDetailResponse,
  ProductReview,
  ProductReviewsResponse,
  ProductsResponse,
} from '../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  productRepository,
  type ProductQueryFilters,
} from '../repositories/productRepository.js';
import { normalizePageParams } from '../utils/helpers.js';

export const productService = {
  async listCatalog(
    filters: ProductQueryFilters,
    pageParam: unknown,
    limitParam: unknown
  ): Promise<ProductsResponse> {
    const { page, perPage } = normalizePageParams(pageParam, limitParam, 12, 48);
    const [paged, facets] = await Promise.all([
      productRepository.findPaged(filters, page, perPage),
      productRepository.getFacets(),
    ]);
    return {
      ...paged,
      facets,
    };
  },

  async listReviews(
    productId: number,
    options: { rating?: number; sort?: string; page?: unknown; limit?: unknown }
  ): Promise<ProductReviewsResponse> {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }
    const { page, perPage } = normalizePageParams(options.page, options.limit, 5, 24);
    return productRepository.findReviewsPaged(productId, {
      rating: options.rating,
      sort: options.sort,
      pageParam: page,
      perPage,
    });
  },

  async getProductDetail(productId: number): Promise<ProductDetailResponse> {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }
    const [reviews, related, recommended] = await Promise.all([
      productRepository.findReviewsByProductId(productId),
      productRepository.findRelated(productId, product.category, 3),
      productRepository.findRecommended(productId, 4),
    ]);
    return { product, reviews, related, recommended };
  },

  async addProductReview(input: {
    productId: number;
    userId: number | null;
    author: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<{ review: ProductReview; rating: number; reviewCount: number }> {
    const product = await productRepository.findById(input.productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    if (
      !input.author ||
      !input.title ||
      !input.comment ||
      Number.isNaN(input.rating) ||
      input.rating < 1 ||
      input.rating > 5
    ) {
      throw new AppError(
        400,
        'Please provide your name, rating (1–5), title, and review.'
      );
    }

    return productRepository.addReview({
      productId: input.productId,
      userId: input.userId,
      author: input.author,
      rating: Math.round(input.rating),
      title: input.title,
      comment: input.comment,
      verified: input.userId !== null,
    });
  },
};
