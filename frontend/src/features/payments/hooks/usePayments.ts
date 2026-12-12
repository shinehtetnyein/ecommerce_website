import { useQuery } from '@tanstack/react-query';
import { paymentsService } from '../services/paymentsService';

export function usePaymentMethodsQuery() {
  return useQuery({
    queryKey: ['payments', 'methods'],
    queryFn: paymentsService.listMethods,
  });
}
