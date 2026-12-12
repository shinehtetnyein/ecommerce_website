import { useQuery } from '@tanstack/react-query';
import { shippingService } from '../services/shippingService';

export function useShippingOptionsQuery(subtotal = 0) {
  return useQuery({
    queryKey: ['shipping', 'options', subtotal],
    queryFn: () => shippingService.listOptions(subtotal),
  });
}
