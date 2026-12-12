import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { CouponInfo } from '../../../types';

export const couponsService = {
  async list(): Promise<CouponInfo[]> {
    const res = await axiosInstance.get(API_ENDPOINTS.COUPONS.LIST);
    const data = unwrapEnvelope<{ coupons: CouponInfo[] }>(res.data);
    return data.coupons;
  },

  async validate(code: string, subtotal: number): Promise<{
    discountAmount: number;
    appliedPromo: { code: string; label: string } | null;
    promoError: string | null;
  }> {
    const res = await axiosInstance.post(API_ENDPOINTS.COUPONS.VALIDATE, { code, subtotal });
    return unwrapEnvelope(res.data);
  },
};
