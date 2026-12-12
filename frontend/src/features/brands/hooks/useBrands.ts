import { useQuery } from '@tanstack/react-query';
import { brandsService } from '../services/brandsService';

export function useBrandsQuery() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: brandsService.list,
  });
}
