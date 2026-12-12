import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { CategorySummary } from '../../../types';

export const categoriesService = {
  async list(): Promise<CategorySummary[]> {
    const res = await axiosInstance.get(API_ENDPOINTS.CATEGORIES.LIST);
    const data = unwrapEnvelope<{ categories: CategorySummary[] }>(res.data);
    return data.categories;
  },
};
