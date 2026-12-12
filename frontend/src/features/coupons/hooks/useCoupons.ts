import { useMutation, useQuery } from '@tanstack/react-query';
import { couponsService } from '../services/couponsService';

export function useCouponsQuery() {
  return useQuery({
    queryKey: ['coupons'],
    queryFn: couponsService.list,
  });
}

export function useValidateCouponMutation() {
  return useMutation({
    mutationFn: ({ code, subtotal }: { code: string; subtotal: number }) =>
      couponsService.validate(code, subtotal),
  });
}
