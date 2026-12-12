import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { BrandSummary } from '../../../types';

export const brandsService = {
  async list(): Promise<BrandSummary[]> {
    const res = await axiosInstance.get(API_ENDPOINTS.BRANDS.LIST);
    const data = unwrapEnvelope<{ brands: BrandSummary[] }>(res.data);
    return data.brands;
  },
};
