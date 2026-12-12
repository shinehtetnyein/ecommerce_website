import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { Order, OrdersListResponse } from '../../../types';

export const ordersService = {
  async list(
    params: { q?: string; status?: string; sort?: string; page?: number; limit?: number } = {},
    signal?: AbortSignal
  ): Promise<OrdersListResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.ORDERS.LIST, { params, signal });
    return unwrapEnvelope<OrdersListResponse>(res.data);
  },

  async track(orderId: string, email: string): Promise<{ order: Order }> {
    const res = await axiosInstance.get(API_ENDPOINTS.ORDERS.TRACK, {
      params: { orderId: orderId.trim(), email: email.trim() },
    });
    return unwrapEnvelope<{ order: Order }>(res.data);
  },

  async cancel(orderId: string): Promise<{ order: Order }> {
    const res = await axiosInstance.post(API_ENDPOINTS.ORDERS.CANCEL(orderId));
    return unwrapEnvelope<{ order: Order }>(res.data);
  },
};
