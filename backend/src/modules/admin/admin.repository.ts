import type { Admin as PrismaAdmin } from '@prisma/client';
import { prisma } from '../../config/database.js';
import {
  getPermissionsForRole,
  type AccountStatus,
  type AdminRole,
} from '../../shared/constants/permissions.js';
import type { AdminUser } from '../../shared/types/index.js';
import { toIsoString } from '../../shared/utils/helpers.js';

export interface AdminWithPassword extends AdminUser {
  passwordHash: string;
  tokenVersion: number;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  deletedAt: string | null;
}

export interface AdminAuthState {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  status: AccountStatus;
  tokenVersion: number;
  deletedAt: string | null;
}

function mapAdmin(row: Pick<PrismaAdmin, 'id' | 'name' | 'email' | 'role' | 'status'>): AdminUser {
  const role = (row.role as AdminRole) ?? 'super_admin';
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role,
    status: (row.status as AccountStatus) ?? 'active',
    permissions: getPermissionsForRole(role),
  };
}

export const adminRepository = {
  async findById(id: number): Promise<AdminUser | null> {
    const row = await prisma.admin.findFirst({
      where: { id, deletedAt: null },
    });
    return row ? mapAdmin(row) : null;
  },

  async getAuthState(id: number): Promise<AdminAuthState | null> {
    const row = await prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        tokenVersion: true,
        deletedAt: true,
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as AdminRole,
      status: row.status as AccountStatus,
      tokenVersion: row.tokenVersion,
      deletedAt: row.deletedAt ? toIsoString(row.deletedAt) : null,
    };
  },

  async findByEmail(email: string, includeDeleted = false): Promise<AdminWithPassword | null> {
    const row = await prisma.admin.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
    });
    if (!row) return null;
    return {
      ...mapAdmin(row),
      passwordHash: row.passwordHash,
      tokenVersion: row.tokenVersion,
      failedLoginAttempts: row.failedLoginAttempts,
      lockedUntil: row.lockedUntil ? toIsoString(row.lockedUntil) : null,
      deletedAt: row.deletedAt ? toIsoString(row.deletedAt) : null,
    };
  },

  async listAll(): Promise<AdminUser[]> {
    const rows = await prisma.admin.findMany({
      where: { deletedAt: null },
      orderBy: { id: 'asc' },
    });
    return rows.map(mapAdmin);
  },

  async emailExists(email: string, excludeAdminId?: number): Promise<boolean> {
    const row = await prisma.admin.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        ...(excludeAdminId ? { id: { not: excludeAdminId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(row);
  },

  async create(
    name: string,
    email: string,
    passwordHash: string,
    role: AdminRole = 'manager'
  ): Promise<AdminUser> {
    const created = await prisma.admin.create({
      data: {
        name,
        email: email.trim().toLowerCase(),
        passwordHash,
        role,
        status: 'active',
        tokenVersion: 1,
      },
    });
    return mapAdmin(created);
  },

  async update(
    id: number,
    name: string,
    email: string,
    passwordHash?: string
  ): Promise<AdminUser | null> {
    await prisma.admin.updateMany({
      where: { id, deletedAt: null },
      data: {
        name,
        email: email.trim().toLowerCase(),
        ...(passwordHash ? { passwordHash, tokenVersion: { increment: 1 } } : {}),
        updatedAt: new Date(),
      },
    });
    return this.findById(id);
  },

  async updateRoleOrStatus(
    id: number,
    patch: { role?: AdminRole; status?: AccountStatus }
  ): Promise<AdminUser | null> {
    const existing = await prisma.admin.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) return null;
    const nextRole = patch.role ?? (existing.role as AdminRole);
    const nextStatus = patch.status ?? (existing.status as AccountStatus);
    const shouldBump = nextStatus === 'suspended' || nextRole !== existing.role;

    await prisma.admin.update({
      where: { id },
      data: {
        role: nextRole,
        status: nextStatus,
        ...(shouldBump ? { tokenVersion: { increment: 1 } } : {}),
        updatedAt: new Date(),
      },
    });
    return this.findById(id);
  },

  async recordLoginFailure(
    id: number,
    maxAttempts: number,
    lockoutMs: number
  ): Promise<{ failedAttempts: number; lockedUntil: string | null }> {
    const row = await prisma.admin.findUnique({
      where: { id },
      select: { failedLoginAttempts: true },
    });
    const nextAttempts = (row?.failedLoginAttempts ?? 0) + 1;
    const lockedUntilDate =
      nextAttempts >= maxAttempts ? new Date(Date.now() + lockoutMs) : null;
    await prisma.admin.update({
      where: { id },
      data: {
        failedLoginAttempts: nextAttempts,
        lockedUntil: lockedUntilDate,
        updatedAt: new Date(),
      },
    });
    return {
      failedAttempts: nextAttempts,
      lockedUntil: lockedUntilDate ? lockedUntilDate.toISOString() : null,
    };
  },

  async recordLoginSuccess(id: number): Promise<void> {
    const now = new Date();
    await prisma.admin.update({
      where: { id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
        updatedAt: now,
      },
    });
  },
};
