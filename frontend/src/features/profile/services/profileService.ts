import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { SavedAddress, User } from '../../../types';

export const profileService = {
  async updateProfile(payload: { name: string; email: string; phone?: string }): Promise<{ user: User }> {
    const res = await axiosInstance.put(API_ENDPOINTS.ACCOUNT.PROFILE, payload);
    return unwrapEnvelope<{ user: User }>(res.data);
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ ok: boolean; user: User; token?: string }> {
    const res = await axiosInstance.put(API_ENDPOINTS.ACCOUNT.PASSWORD, payload);
    return unwrapEnvelope(res.data);
  },

  async addAddress(payload: Omit<SavedAddress, 'id' | 'user_id'>): Promise<{ addresses: SavedAddress[] }> {
    const res = await axiosInstance.post(API_ENDPOINTS.ACCOUNT.ADDRESSES, payload);
    return unwrapEnvelope<{ addresses: SavedAddress[] }>(res.data);
  },

  async removeAddress(id: number): Promise<{ addresses: SavedAddress[] }> {
    const res = await axiosInstance.delete(API_ENDPOINTS.ACCOUNT.ADDRESS_BY_ID(id));
    return unwrapEnvelope<{ addresses: SavedAddress[] }>(res.data);
  },
};
