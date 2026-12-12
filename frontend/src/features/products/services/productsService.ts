import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { ProductDetailResponse, ProductsResponse } from '../../../types';
import type { ProductFilterParams } from '../types';

export const productsService = {
  async list(params: ProductFilterParams = {}, signal?: AbortSignal): Promise<ProductsResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.PRODUCTS.LIST, {
      params,
      signal,
    });
    return unwrapEnvelope<ProductsResponse>(res.data);
  },

  async detail(id: number | string, signal?: AbortSignal): Promise<ProductDetailResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.PRODUCTS.DETAIL(id), { signal });
    return unwrapEnvelope<ProductDetailResponse>(res.data);
  },
};
