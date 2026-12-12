import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppDispatch, useAppSelector } from '../../../hooks/useAppDispatch';
import { setAuthToken } from '../../../services/storage/tokenStorage';
import { fetchCurrentUser, logoutCurrentUser, setUser } from '../authSlice';
import { authService } from '../services/authService';
import type { LoginPayload, RegisterPayload } from '../types';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useAuth() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { user, authLoading } = useAppSelector((state) => state.auth);

  const meQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const data = await authService.me();
      dispatch(setUser(data.user));
      return data.user;
    },
    enabled: false,
  });

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: async (data) => {
      if (data.token) setAuthToken(data.token);
      dispatch(setUser(data.user));
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => authService.register(payload),
    onSuccess: async (data) => {
      if (data.token) setAuthToken(data.token);
      dispatch(setUser(data.user));
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => dispatch(logoutCurrentUser()).unwrap(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  return {
    user,
    authLoading,
    meQuery,
    refreshAuth: () => dispatch(fetchCurrentUser()),
    loginMutation,
    registerMutation,
    logoutMutation,
  };
}
