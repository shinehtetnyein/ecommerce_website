import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { WishlistResponse } from '../../../types';

export const wishlistService = {
  async getWishlist(): Promise<WishlistResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.WISHLIST.ROOT);
    return unwrapEnvelope<WishlistResponse>(res.data);
  },

  async toggle(productId: number): Promise<WishlistResponse> {
    const res = await axiosInstance.post(API_ENDPOINTS.WISHLIST.TOGGLE, { productId });
    return unwrapEnvelope<WishlistResponse>(res.data);
  },
};
