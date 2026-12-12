import { useQuery } from '@tanstack/react-query';
import { productsService } from '../services/productsService';
import type { ProductFilterParams } from '../types';

export function useProductsQuery(params: ProductFilterParams, enabled = true) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: ({ signal }) => productsService.list(params, signal),
    enabled,
  });
}

export function useProductDetailQuery(id: string | number | undefined) {
  return useQuery({
    queryKey: ['products', 'detail', id],
    queryFn: ({ signal }) => productsService.detail(id!, signal),
    enabled: Boolean(id),
  });
}
