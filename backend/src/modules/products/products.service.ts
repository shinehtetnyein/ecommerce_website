import { AppError } from '../../shared/errors/AppError.js';
import type { ProductDetailResponse, ProductsResponse } from '../../shared/types/index.js';
import { normalizePageParams } from '../../shared/utils/helpers.js';
import { reviewsRepository } from '../reviews/reviews.repository.js';
import { productsRepository, type ProductQueryFilters } from './products.repository.js';

export const productsService = {
  async listCatalog(
    filters: ProductQueryFilters,
    pageParam: unknown,
    limitParam: unknown
  ): Promise<ProductsResponse> {
    const { page, perPage } = normalizePageParams(pageParam, limitParam, 12, 48);
    const [paged, facets] = await Promise.all([
      productsRepository.findPaged(filters, page, perPage),
      productsRepository.getFacets(),
    ]);
    return {
      ...paged,
      facets,
    };
  },

  async getProductDetail(productId: number): Promise<ProductDetailResponse> {
    const product = await productsRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }
    const [reviews, related, recommended] = await Promise.all([
      reviewsRepository.findByProductId(productId),
      productsRepository.findRelated(productId, product.category, 3),
      productsRepository.findRecommended(productId, 4),
    ]);
    return { product, reviews, related, recommended };
  },
};
