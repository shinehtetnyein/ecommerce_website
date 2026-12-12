import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type { User } from '../../../types';
import type { AuthSessionResponse, LoginPayload, RegisterPayload } from '../types';

export const authService = {
  async me(): Promise<{ user: User | null }> {
    const res = await axiosInstance.get(API_ENDPOINTS.AUTH.ME);
    return unwrapEnvelope<{ user: User | null }>(res.data);
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGIN, payload);
    return unwrapEnvelope<AuthSessionResponse>(res.data);
  },

  async register(payload: RegisterPayload): Promise<AuthSessionResponse> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.REGISTER, payload);
    return unwrapEnvelope<AuthSessionResponse>(res.data);
  },

  async logout(): Promise<{ ok: boolean }> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT);
    return unwrapEnvelope<{ ok: boolean }>(res.data);
  },

  async logoutAll(): Promise<{ ok: boolean; message: string }> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.LOGOUT_ALL);
    return unwrapEnvelope<{ ok: boolean; message: string }>(res.data);
  },

  async forgotPassword(email: string): Promise<{
    message: string;
    previewUrl?: string;
    devToken?: string;
    expiresAt?: string;
  }> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
    return unwrapEnvelope(res.data);
  },

  async resetPassword(payload: {
    token: string;
    password: string;
    password_confirmation: string;
  }): Promise<{ message: string }> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, payload);
    return unwrapEnvelope<{ message: string }>(res.data);
  },

  async verifyEmail(token: string): Promise<{ user: User; message: string }> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.VERIFY_EMAIL, { token });
    return unwrapEnvelope<{ user: User; message: string }>(res.data);
  },

  async resendVerification(): Promise<{
    alreadyVerified: boolean;
    message: string;
    previewUrl?: string;
    devToken?: string;
    expiresAt?: string;
  }> {
    const res = await axiosInstance.post(API_ENDPOINTS.AUTH.RESEND_VERIFICATION);
    return unwrapEnvelope(res.data);
  },
};
