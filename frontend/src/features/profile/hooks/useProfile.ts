import { useMutation } from '@tanstack/react-query';
import { setAuthToken } from '../../../services/storage/tokenStorage';
import { profileService } from '../services/profileService';

export function useUpdateProfileMutation() {
  return useMutation({
    mutationFn: profileService.updateProfile,
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: profileService.changePassword,
    onSuccess: (res) => {
      if (res.token) setAuthToken(res.token);
    },
  });
}

export function useAddressMutations() {
  const addAddress = useMutation({ mutationFn: profileService.addAddress });
  const removeAddress = useMutation({ mutationFn: profileService.removeAddress });
  return { addAddress, removeAddress };
}
