import { useQuery } from '@tanstack/react-query';
import { adminService } from '../services/adminService';

export function useAdminDashboardQuery(enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: ({ signal }) => adminService.dashboard(signal),
    enabled,
  });
}
