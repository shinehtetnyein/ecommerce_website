import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { CheckoutPayload, CheckoutResponse } from '../types';

export const checkoutService = {
  async placeOrder(payload: CheckoutPayload): Promise<CheckoutResponse> {
    const res = await axiosInstance.post(API_ENDPOINTS.CHECKOUT.PLACE_ORDER, payload, {
      headers: payload.idempotencyKey
        ? { 'Idempotency-Key': payload.idempotencyKey }
        : undefined,
    });
    return unwrapEnvelope<CheckoutResponse>(res.data);
  },
};
