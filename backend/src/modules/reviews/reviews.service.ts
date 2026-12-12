import { AppError } from '../../shared/errors/AppError.js';
import type { ProductReview, ProductReviewsResponse } from '../../shared/types/index.js';
import { normalizePageParams } from '../../shared/utils/helpers.js';
import { productsRepository } from '../products/products.repository.js';
import { reviewsRepository } from './reviews.repository.js';

export const reviewsService = {
  async listByProduct(
    productId: number,
    options: { rating?: number; sort?: string; page?: unknown; limit?: unknown }
  ): Promise<ProductReviewsResponse> {
    const product = await productsRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }
    const { page, perPage } = normalizePageParams(options.page, options.limit, 5, 24);
    return reviewsRepository.findPaged(productId, {
      rating: options.rating,
      sort: options.sort,
      pageParam: page,
      perPage,
    });
  },

  async createReview(input: {
    productId: number;
    userId: number | null;
    author: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<{ review: ProductReview; rating: number; reviewCount: number }> {
    const product = await productsRepository.findById(input.productId);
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

    return reviewsRepository.addReview({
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
