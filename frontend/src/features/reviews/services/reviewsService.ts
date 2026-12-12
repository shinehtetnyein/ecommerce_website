import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { ProductReview, ProductReviewsResponse } from '../../../types';

export const reviewsService = {
  async list(
    productId: number,
    params: { rating?: number | string; sort?: string; page?: number; limit?: number } = {}
  ): Promise<ProductReviewsResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.PRODUCTS.REVIEWS(productId), { params });
    return unwrapEnvelope<ProductReviewsResponse>(res.data);
  },

  async create(
    productId: number,
    payload: { author: string; rating: number; title: string; comment: string }
  ): Promise<{ review: ProductReview; rating: number; reviewCount: number }> {
    const res = await axiosInstance.post(API_ENDPOINTS.PRODUCTS.REVIEWS(productId), payload);
    return unwrapEnvelope(res.data);
  },
};
