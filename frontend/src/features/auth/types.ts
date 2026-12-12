import type { AdminUser, User } from '../../types';

export interface AuthState {
  user: User | null;
  authLoading: boolean;
  admin: AdminUser | null;
  adminLoading: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface AuthSessionResponse {
  user: User;
  token?: string;
  tokenType?: 'Bearer';
  expiresIn?: number;
  verificationPreviewUrl?: string;
  devVerificationToken?: string;
}
