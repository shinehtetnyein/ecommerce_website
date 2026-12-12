import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { CartSummary, DeliveryMethod } from '../../../types';

export const cartService = {
  async getCart(
    deliveryMethod: DeliveryMethod = 'standard',
    promoCode = ''
  ): Promise<CartSummary> {
    const res = await axiosInstance.get(API_ENDPOINTS.CART.ROOT, {
      params: {
        deliveryMethod,
        ...(promoCode ? { promoCode } : {}),
      },
    });
    return unwrapEnvelope<CartSummary>(res.data);
  },

  async addItem(payload: {
    productId: number;
    color?: string;
    qty?: number;
  }): Promise<CartSummary> {
    const res = await axiosInstance.post(API_ENDPOINTS.CART.ROOT, payload);
    return unwrapEnvelope<CartSummary>(res.data);
  },

  async updateItemQty(
    cartItemId: number,
    payload: {
      qty: number;
      deliveryMethod?: DeliveryMethod;
      promoCode?: string;
    }
  ): Promise<CartSummary> {
    const res = await axiosInstance.patch(API_ENDPOINTS.CART.ITEM(cartItemId), payload);
    return unwrapEnvelope<CartSummary>(res.data);
  },

  async removeItem(cartItemId: number): Promise<CartSummary> {
    const res = await axiosInstance.delete(API_ENDPOINTS.CART.ITEM(cartItemId));
    return unwrapEnvelope<CartSummary>(res.data);
  },
};
