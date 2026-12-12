import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { ShippingOption } from '../../../types';

export const shippingService = {
  async listOptions(subtotal = 0): Promise<{
    freeShippingThreshold: number;
    options: ShippingOption[];
  }> {
    const res = await axiosInstance.get(API_ENDPOINTS.SHIPPING.OPTIONS, {
      params: { subtotal },
    });
    return unwrapEnvelope(res.data);
  },
};
