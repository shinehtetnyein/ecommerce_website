import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { PaymentMethodInfo } from '../../../types';

export const paymentsService = {
  async listMethods(): Promise<PaymentMethodInfo[]> {
    const res = await axiosInstance.get(API_ENDPOINTS.PAYMENTS.METHODS);
    const data = unwrapEnvelope<{ methods: PaymentMethodInfo[] }>(res.data);
    return data.methods;
  },
};
