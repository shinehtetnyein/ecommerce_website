import type { Prisma, User as PrismaUser, UserAddress as PrismaAddress } from '@prisma/client';
import { prisma } from '../../config/database.js';
import type { AccountStatus, UserRole } from '../../shared/constants/permissions.js';
import type { AdminCustomerRow, PaginationMeta, SavedAddress, User } from '../../shared/types/index.js';
import { buildPaginationMeta, toIsoString } from '../../shared/utils/helpers.js';

export interface UserWithPassword extends User {
  passwordHash: string;
  tokenVersion: number;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  deletedAt: string | null;
}

export interface UserAuthState {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  tokenVersion: number;
  deletedAt: string | null;
}

function mapAddress(row: PrismaAddress): SavedAddress {
  return {
    id: row.id,
    user_id: row.userId,
    label: row.label,
    recipient: row.recipient,
    phone: row.phone,
    address: row.address,
    city: row.city,
    region: row.region,
    postalCode: row.postalCode,
    isDefault: row.isDefault,
  };
}

function mapUser(row: PrismaUser, addresses: SavedAddress[]): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role as UserRole,
    status: row.status as AccountStatus,
    emailVerified: Boolean(row.emailVerifiedAt),
    addresses,
    createdAt: toIsoString(row.createdAt),
  };
}

function mapUserWithPassword(row: PrismaUser, addresses: SavedAddress[]): UserWithPassword {
  return {
    ...mapUser(row, addresses),
    passwordHash: row.passwordHash,
    tokenVersion: row.tokenVersion,
    failedLoginAttempts: row.failedLoginAttempts,
    lockedUntil: row.lockedUntil ? toIsoString(row.lockedUntil) : null,
    deletedAt: row.deletedAt ? toIsoString(row.deletedAt) : null,
  };
}

export const usersRepository = {
  async findAddressesByUserId(userId: number): Promise<SavedAddress[]> {
    const rows = await prisma.userAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
    });
    return rows.map(mapAddress);
  },

  async findById(id: number): Promise<User | null> {
    const row = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
      },
    });
    if (!row) return null;
    return mapUser(row, row.addresses.map(mapAddress));
  },

  async getAuthState(id: number): Promise<UserAuthState | null> {
    const row = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        tokenVersion: true,
        deletedAt: true,
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as UserRole,
      status: row.status as AccountStatus,
      emailVerified: Boolean(row.emailVerifiedAt),
      tokenVersion: row.tokenVersion,
      deletedAt: row.deletedAt ? toIsoString(row.deletedAt) : null,
    };
  },

  async findAuthById(id: number): Promise<UserWithPassword | null> {
    const row = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
      },
    });
    if (!row) return null;
    return mapUserWithPassword(row, row.addresses.map(mapAddress));
  },

  async findAuthByEmail(email: string, includeDeleted = false): Promise<UserWithPassword | null> {
    const normalized = email.trim().toLowerCase();
    const row = await prisma.user.findFirst({
      where: {
        email: normalized,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        addresses: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
      },
    });
    if (!row) return null;
    return mapUserWithPassword(row, row.addresses.map(mapAddress));
  },

  async emailExists(email: string, excludeUserId?: number): Promise<boolean> {
    const row = await prisma.user.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(row);
  },

  async create(
    name: string,
    email: string,
    passwordHash: string,
    options?: { verified?: boolean; role?: UserRole }
  ): Promise<UserWithPassword> {
    const now = new Date();
    const created = await prisma.user.create({
      data: {
        name,
        email: email.trim().toLowerCase(),
        phone: '',
        passwordHash,
        role: options?.role ?? 'customer',
        status: 'active',
        emailVerifiedAt: options?.verified ? now : null,
        tokenVersion: 1,
        createdAt: now,
        updatedAt: now,
      },
      include: { addresses: true },
    });
    return mapUserWithPassword(created, []);
  },

  async updateProfile(
    userId: number,
    name: string,
    email: string,
    phone: string
  ): Promise<User | null> {
    await prisma.user.updateMany({
      where: { id: userId, deletedAt: null },
      data: {
        name,
        email: email.trim().toLowerCase(),
        phone,
        updatedAt: new Date(),
      },
    });
    return this.findById(userId);
  },

  async updatePassword(userId: number, passwordHash: string): Promise<number> {
    await prisma.user.updateMany({
      where: { id: userId, deletedAt: null },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
        failedLoginAttempts: 0,
        lockedUntil: null,
        updatedAt: new Date(),
      },
    });
    const state = await this.getAuthState(userId);
    return state?.tokenVersion ?? 1;
  },

  async markEmailVerified(userId: number): Promise<User | null> {
    const existing = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { emailVerifiedAt: true },
    });
    if (!existing) return null;
    if (!existing.emailVerifiedAt) {
      await prisma.user.update({
        where: { id: userId },
        data: { emailVerifiedAt: new Date(), updatedAt: new Date() },
      });
    }
    return this.findById(userId);
  },

  async incrementTokenVersion(userId: number): Promise<number> {
    await prisma.user.updateMany({
      where: { id: userId, deletedAt: null },
      data: { tokenVersion: { increment: 1 }, updatedAt: new Date() },
    });
    const state = await this.getAuthState(userId);
    return state?.tokenVersion ?? 1;
  },

  async recordLoginFailure(
    userId: number,
    maxAttempts: number,
    lockoutMs: number
  ): Promise<{ failedAttempts: number; lockedUntil: string | null }> {
    const row = await prisma.user.findUnique({
      where: { id: userId },
      select: { failedLoginAttempts: true },
    });
    const nextAttempts = (row?.failedLoginAttempts ?? 0) + 1;
    const lockedUntilDate =
      nextAttempts >= maxAttempts ? new Date(Date.now() + lockoutMs) : null;
    await prisma.user.update({
      where: { id: userId },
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

  async recordLoginSuccess(userId: number): Promise<void> {
    const now = new Date();
    await prisma.user.update({
      where: { id: userId },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
        updatedAt: now,
      },
    });
  },

  async updateStatusAndRole(
    userId: number,
    patch: { status?: AccountStatus; role?: UserRole }
  ): Promise<User | null> {
    const existing = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
    if (!existing) return null;
    const nextStatus = patch.status ?? (existing.status as AccountStatus);
    const nextRole = patch.role ?? (existing.role as UserRole);
    await prisma.user.update({
      where: { id: userId },
      data: {
        status: nextStatus,
        role: nextRole,
        ...(nextStatus === 'suspended' ? { tokenVersion: { increment: 1 } } : {}),
        updatedAt: new Date(),
      },
    });
    return this.findById(userId);
  },

  async createAddress(
    userId: number,
    input: {
      label: string;
      recipient: string;
      phone: string;
      address: string;
      city: string;
      region: string;
      postalCode: string;
      isDefault: boolean;
    }
  ): Promise<SavedAddress[]> {
    await prisma.$transaction(async (tx) => {
      const count = await tx.userAddress.count({ where: { userId } });
      const shouldBeDefault = input.isDefault || count === 0;
      if (shouldBeDefault) {
        await tx.userAddress.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }
      await tx.userAddress.create({
        data: {
          userId,
          label: input.label,
          recipient: input.recipient,
          phone: input.phone,
          address: input.address,
          city: input.city,
          region: input.region,
          postalCode: input.postalCode,
          isDefault: shouldBeDefault,
        },
      });
    });
    return this.findAddressesByUserId(userId);
  },

  async deleteAddress(userId: number, addressId: number): Promise<SavedAddress[]> {
    await prisma.userAddress.deleteMany({
      where: { id: addressId, userId },
    });
    return this.findAddressesByUserId(userId);
  },

  async listCustomersWithStats(): Promise<AdminCustomerRow[]> {
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      orderBy: { id: 'asc' },
      include: {
        orders: {
          select: { orderStatus: true, totalAmount: true },
        },
      },
    });
    return users.map((u) => {
      const totalSpent = u.orders
        .filter((o) => o.orderStatus !== 'cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '-',
        role: u.role as UserRole,
        status: u.status as AccountStatus,
        emailVerified: Boolean(u.emailVerifiedAt),
        deletedAt: u.deletedAt ? toIsoString(u.deletedAt) : null,
        ordersCount: u.orders.length,
        totalSpent,
        createdAt: toIsoString(u.createdAt),
      };
    });
  },

  async listCustomersWithStatsPaged(options: {
    q?: string;
    status?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }): Promise<{ items: AdminCustomerRow[]; pagination: PaginationMeta }> {
    const where: Prisma.UserWhereInput = {};
    if (options.status === 'archived') {
      where.deletedAt = { not: null };
    } else if (options.status === 'suspended') {
      where.deletedAt = null;
      where.status = 'suspended';
    } else if (options.status === 'active') {
      where.deletedAt = null;
      where.status = 'active';
    } else if (options.status !== 'all') {
      where.deletedAt = null;
    }

    const clean = options.q?.trim();
    if (clean) {
      where.OR = [
        { name: { contains: clean } },
        { email: { contains: clean } },
        { phone: { contains: clean } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      include: {
        orders: { select: { orderStatus: true, totalAmount: true } },
      },
    });

    const mapped: AdminCustomerRow[] = users.map((u) => {
      const totalSpent = u.orders
        .filter((o) => o.orderStatus !== 'cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '-',
        role: u.role as UserRole,
        status: u.status as AccountStatus,
        emailVerified: Boolean(u.emailVerifiedAt),
        deletedAt: u.deletedAt ? toIsoString(u.deletedAt) : null,
        ordersCount: u.orders.length,
        totalSpent,
        createdAt: toIsoString(u.createdAt),
      };
    });

    switch (options.sort) {
      case 'newest':
        mapped.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id);
        break;
      case 'orders_desc':
        mapped.sort((a, b) => b.ordersCount - a.ordersCount || a.id - b.id);
        break;
      case 'spent_desc':
        mapped.sort((a, b) => b.totalSpent - a.totalSpent || a.id - b.id);
        break;
      default:
        mapped.sort((a, b) => a.id - b.id);
        break;
    }

    const perPage = options.perPage ?? 10;
    const pagination = buildPaginationMeta(mapped.length, options.pageParam, perPage);
    const start = (pagination.currentPage - 1) * perPage;

    return {
      items: mapped.slice(start, start + perPage),
      pagination,
    };
  },

  async deleteById(id: number): Promise<boolean> {
    const res = await prisma.user.updateMany({
      where: { id, deletedAt: null },
      data: {
        deletedAt: new Date(),
        tokenVersion: { increment: 1 },
        updatedAt: new Date(),
      },
    });
    return res.count > 0;
  },

  async restoreById(id: number): Promise<boolean> {
    const res = await prisma.user.updateMany({
      where: { id, deletedAt: { not: null } },
      data: {
        deletedAt: null,
        updatedAt: new Date(),
      },
    });
    return res.count > 0;
  },

  async countAll(): Promise<number> {
    return prisma.user.count({ where: { deletedAt: null } });
  },
};
