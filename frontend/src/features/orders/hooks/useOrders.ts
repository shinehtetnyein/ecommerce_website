import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersService } from '../services/ordersService';

export function useOrdersQuery(
  params: { q?: string; status?: string; sort?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: ['orders', params],
    queryFn: ({ signal }) => ordersService.list(params, signal),
    enabled,
  });
}

export function useCancelOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => ordersService.cancel(orderId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}
