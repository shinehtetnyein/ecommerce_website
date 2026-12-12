import type { AccountStatus, AdminRole, UserRole } from '../constants/permissions.js';
import type { AdminUser } from '../types/index.js';

export interface AuthenticatedUserContext {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  tokenVersion: number;
  via: 'bearer' | 'session';
}

export interface AuthenticatedAdminContext extends AdminUser {
  tokenVersion: number;
  via: 'bearer' | 'session';
}

export interface OwnerContext {
  ownerKey: string;
  userId: number | null;
}

export interface PagedQueryOptions {
  q?: string;
  sort?: string;
  page?: unknown;
  limit?: unknown;
}

export interface PaymentMethodMapper {
  toPrisma: (method: string) => 'CASH_ON_DELIVERY' | 'BANK_TRANSFER' | 'CARD_VERIFICATION';
  fromPrisma: (method: string) => 'Cash On Delivery' | 'Bank Transfer' | 'Card Verification';
}
