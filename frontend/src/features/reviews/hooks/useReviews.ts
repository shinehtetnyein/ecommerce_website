import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewsService } from '../services/reviewsService';

export function useProductReviewsQuery(
  productId: number,
  params: { rating?: number | string; sort?: string; page?: number; limit?: number } = {}
) {
  return useQuery({
    queryKey: ['reviews', productId, params],
    queryFn: () => reviewsService.list(productId, params),
    enabled: productId > 0,
  });
}

export function useCreateReviewMutation(productId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { author: string; rating: number; title: string; comment: string }) =>
      reviewsService.create(productId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      await queryClient.invalidateQueries({ queryKey: ['products', 'detail', String(productId)] });
    },
  });
}
