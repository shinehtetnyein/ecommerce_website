import type { AccountStatus, UserRole } from '../../shared/permissions.js';
import type { AdminCustomerRow, PaginationMeta, SavedAddress, User } from '../../shared/types.js';
import {
  executeSql,
  queryOne,
  queryRows,
  runInTransaction,
  toIsoString,
  toMySqlDatetime,
} from '../db/client.js';
import { buildPaginationMeta } from '../utils/helpers.js';

interface UserRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: UserRole;
  status: AccountStatus;
  email_verified_at: Date | string | null;
  token_version: number;
  failed_login_attempts: number;
  locked_until: Date | string | null;
  last_login_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  deleted_at: Date | string | null;
}

interface AddressRow {
  id: number;
  user_id: number;
  label: string;
  recipient: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postal_code: string;
  is_default: number;
  created_at: Date | string;
  updated_at: Date | string;
}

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

function mapAddress(row: AddressRow): SavedAddress {
  return {
    id: row.id,
    user_id: row.user_id,
    label: row.label,
    recipient: row.recipient,
    phone: row.phone,
    address: row.address,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    isDefault: row.is_default === 1,
  };
}

function mapUser(row: UserRow, addresses: SavedAddress[]): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role ?? 'customer',
    status: row.status ?? 'active',
    emailVerified: Boolean(row.email_verified_at),
    addresses,
    createdAt: toIsoString(row.created_at),
  };
}

function mapUserWithPassword(row: UserRow, addresses: SavedAddress[]): UserWithPassword {
  return {
    ...mapUser(row, addresses),
    passwordHash: row.password_hash,
    tokenVersion: Number(row.token_version ?? 1),
    failedLoginAttempts: Number(row.failed_login_attempts ?? 0),
    lockedUntil: row.locked_until ? toIsoString(row.locked_until) : null,
    deletedAt: row.deleted_at ? toIsoString(row.deleted_at) : null,
  };
}

export const userRepository = {
  async findAddressesByUserId(userId: number): Promise<SavedAddress[]> {
    const rows = await queryRows<AddressRow>(
      'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, id ASC',
      [userId]
    );
    return rows.map(mapAddress);
  },

  async findById(id: number): Promise<User | null> {
    const row = await queryOne<UserRow>(
      'SELECT * FROM users WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    if (!row) return null;
    const addresses = await this.findAddressesByUserId(row.id);
    return mapUser(row, addresses);
  },

  async getAuthState(id: number): Promise<UserAuthState | null> {
    const row = await queryOne<{
      id: number;
      name: string;
      email: string;
      role: UserRole;
      status: AccountStatus;
      email_verified_at: Date | string | null;
      token_version: number;
      deleted_at: Date | string | null;
    }>(
      'SELECT id, name, email, role, status, email_verified_at, token_version, deleted_at FROM users WHERE id = ?',
      [id]
    );
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role ?? 'customer',
      status: row.status ?? 'active',
      emailVerified: Boolean(row.email_verified_at),
      tokenVersion: Number(row.token_version ?? 1),
      deletedAt: row.deleted_at ? toIsoString(row.deleted_at) : null,
    };
  },

  async findAuthById(id: number): Promise<UserWithPassword | null> {
    const row = await queryOne<UserRow>(
      'SELECT * FROM users WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    if (!row) return null;
    const addresses = await this.findAddressesByUserId(row.id);
    return mapUserWithPassword(row, addresses);
  },

  async findAuthByEmail(email: string, includeDeleted = false): Promise<UserWithPassword | null> {
    const sql = includeDeleted
      ? 'SELECT * FROM users WHERE LOWER(email) = LOWER(?)'
      : 'SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND deleted_at IS NULL';
    const row = await queryOne<UserRow>(sql, [email]);
    if (!row) return null;
    const addresses = await this.findAddressesByUserId(row.id);
    return mapUserWithPassword(row, addresses);
  },

  async emailExists(email: string, excludeUserId?: number): Promise<boolean> {
    const row = excludeUserId
      ? await queryOne<{ id: number }>(
          'SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id != ?',
          [email, excludeUserId]
        )
      : await queryOne<{ id: number }>('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [
          email,
        ]);
    return Boolean(row);
  },

  async create(
    name: string,
    email: string,
    passwordHash: string,
    options?: { verified?: boolean; role?: UserRole }
  ): Promise<UserWithPassword> {
    const now = toMySqlDatetime();
    const verifiedAt = options?.verified ? now : null;
    const role: UserRole = options?.role ?? 'customer';
    const res = await executeSql(
      `INSERT INTO users
       (name, email, phone, password_hash, role, status, email_verified_at, token_version, created_at, updated_at)
       VALUES (?, ?, '', ?, ?, 'active', ?, 1, ?, ?)`,
      [name, email, passwordHash, role, verifiedAt, now, now]
    );
    return (await this.findAuthById(res.insertId))!;
  },

  async updateProfile(
    userId: number,
    name: string,
    email: string,
    phone: string
  ): Promise<User | null> {
    await executeSql(
      'UPDATE users SET name = ?, email = ?, phone = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [name, email, phone, toMySqlDatetime(), userId]
    );
    return this.findById(userId);
  },

  async updatePassword(userId: number, passwordHash: string): Promise<number> {
    await executeSql(
      'UPDATE users SET password_hash = ?, token_version = token_version + 1, failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [passwordHash, toMySqlDatetime(), userId]
    );
    const state = await this.getAuthState(userId);
    return state?.tokenVersion ?? 1;
  },

  async markEmailVerified(userId: number): Promise<User | null> {
    const now = toMySqlDatetime();
    await executeSql(
      'UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [now, now, userId]
    );
    return this.findById(userId);
  },

  async incrementTokenVersion(userId: number): Promise<number> {
    await executeSql(
      'UPDATE users SET token_version = token_version + 1, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [toMySqlDatetime(), userId]
    );
    const state = await this.getAuthState(userId);
    return state?.tokenVersion ?? 1;
  },

  async recordLoginFailure(
    userId: number,
    maxAttempts: number,
    lockoutMs: number
  ): Promise<{ failedAttempts: number; lockedUntil: string | null }> {
    const row = await queryOne<{ failed_login_attempts: number }>(
      'SELECT failed_login_attempts FROM users WHERE id = ?',
      [userId]
    );
    const nextAttempts = Number(row?.failed_login_attempts ?? 0) + 1;
    const lockedUntilDate =
      nextAttempts >= maxAttempts ? new Date(Date.now() + lockoutMs) : null;
    await executeSql(
      'UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?',
      [nextAttempts, lockedUntilDate ? toMySqlDatetime(lockedUntilDate) : null, toMySqlDatetime(), userId]
    );
    return {
      failedAttempts: nextAttempts,
      lockedUntil: lockedUntilDate ? lockedUntilDate.toISOString() : null,
    };
  },

  async recordLoginSuccess(userId: number): Promise<void> {
    const now = toMySqlDatetime();
    await executeSql(
      'UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE id = ?',
      [now, now, userId]
    );
  },

  async updateStatusAndRole(
    userId: number,
    patch: { status?: AccountStatus; role?: UserRole }
  ): Promise<User | null> {
    const existing = await queryOne<UserRow>(
      'SELECT * FROM users WHERE id = ? AND deleted_at IS NULL',
      [userId]
    );
    if (!existing) return null;

    const nextStatus = patch.status ?? existing.status;
    const nextRole = patch.role ?? existing.role;
    const bumpToken = nextStatus === 'suspended' ? ', token_version = token_version + 1' : '';
    await executeSql(
      `UPDATE users SET status = ?, role = ?, updated_at = ?${bumpToken} WHERE id = ?`,
      [nextStatus, nextRole, toMySqlDatetime(), userId]
    );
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
    return runInTransaction(async () => {
      const countRow = await queryOne<{ count: number }>(
        'SELECT COUNT(*) as count FROM user_addresses WHERE user_id = ?',
        [userId]
      );
      const shouldBeDefault = input.isDefault || Number(countRow?.count ?? 0) === 0;
      if (shouldBeDefault) {
        await executeSql('UPDATE user_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
      }

      const now = toMySqlDatetime();
      await executeSql(
        `INSERT INTO user_addresses
         (user_id, label, recipient, phone, address, city, region, postal_code, is_default, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          input.label,
          input.recipient,
          input.phone,
          input.address,
          input.city,
          input.region,
          input.postalCode,
          shouldBeDefault ? 1 : 0,
          now,
          now,
        ]
      );

      return this.findAddressesByUserId(userId);
    });
  },

  async deleteAddress(userId: number, addressId: number): Promise<SavedAddress[]> {
    await executeSql('DELETE FROM user_addresses WHERE id = ? AND user_id = ?', [
      addressId,
      userId,
    ]);
    return this.findAddressesByUserId(userId);
  },

  async listCustomersWithStats(): Promise<AdminCustomerRow[]> {
    const rows = await queryRows<{
      id: number;
      name: string;
      email: string;
      phone: string;
      role: UserRole;
      status: AccountStatus;
      emailVerifiedAt: Date | string | null;
      deletedAt: Date | string | null;
      createdAt: Date | string;
      ordersCount: number;
      totalSpent: number;
    }>(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.phone,
         u.role,
         u.status,
         u.email_verified_at as emailVerifiedAt,
         u.deleted_at as deletedAt,
         u.created_at as createdAt,
         COUNT(o.id) as ordersCount,
         COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as totalSpent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.deleted_at IS NULL
       GROUP BY u.id, u.name, u.email, u.phone, u.role, u.status, u.email_verified_at, u.deleted_at, u.created_at
       ORDER BY u.id ASC`
    );

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone || '-',
      role: r.role ?? 'customer',
      status: r.status ?? 'active',
      emailVerified: Boolean(r.emailVerifiedAt),
      deletedAt: r.deletedAt ? toIsoString(r.deletedAt) : null,
      ordersCount: Number(r.ordersCount),
      totalSpent: Number(r.totalSpent),
      createdAt: toIsoString(r.createdAt),
    }));
  },

  async listCustomersWithStatsPaged(options: {
    q?: string;
    status?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }): Promise<{ items: AdminCustomerRow[]; pagination: PaginationMeta }> {
    const clean = options.q?.trim().toLowerCase();
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (options.status === 'archived') {
      conditions.push('u.deleted_at IS NOT NULL');
    } else if (options.status === 'suspended') {
      conditions.push("u.deleted_at IS NULL AND u.status = 'suspended'");
    } else if (options.status === 'active') {
      conditions.push("u.deleted_at IS NULL AND u.status = 'active'");
    } else if (options.status !== 'all') {
      conditions.push('u.deleted_at IS NULL');
    }

    if (clean) {
      const like = `%${clean}%`;
      conditions.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.phone) LIKE ?)');
      params.push(like, like, like);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'ORDER BY u.id ASC';
    switch (options.sort) {
      case 'newest':
        orderBy = 'ORDER BY u.created_at DESC, u.id DESC';
        break;
      case 'orders_desc':
        orderBy = 'ORDER BY ordersCount DESC, u.id ASC';
        break;
      case 'spent_desc':
        orderBy = 'ORDER BY totalSpent DESC, u.id ASC';
        break;
    }

    const perPage = options.perPage ?? 10;
    const countRow = await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM users u ${where}`,
      params
    );
    const pagination = buildPaginationMeta(Number(countRow?.total ?? 0), options.pageParam, perPage);
    const offset = (pagination.currentPage - 1) * perPage;

    const rows = await queryRows<{
      id: number;
      name: string;
      email: string;
      phone: string;
      role: UserRole;
      status: AccountStatus;
      emailVerifiedAt: Date | string | null;
      deletedAt: Date | string | null;
      createdAt: Date | string;
      ordersCount: number;
      totalSpent: number;
    }>(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.phone,
         u.role,
         u.status,
         u.email_verified_at as emailVerifiedAt,
         u.deleted_at as deletedAt,
         u.created_at as createdAt,
         COUNT(o.id) as ordersCount,
         COALESCE(SUM(CASE WHEN o.order_status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as totalSpent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       ${where}
       GROUP BY u.id, u.name, u.email, u.phone, u.role, u.status, u.email_verified_at, u.deleted_at, u.created_at
       ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        phone: r.phone || '-',
        role: r.role ?? 'customer',
        status: r.status ?? 'active',
        emailVerified: Boolean(r.emailVerifiedAt),
        deletedAt: r.deletedAt ? toIsoString(r.deletedAt) : null,
        ordersCount: Number(r.ordersCount),
        totalSpent: Number(r.totalSpent),
        createdAt: toIsoString(r.createdAt),
      })),
      pagination,
    };
  },

  async deleteById(id: number): Promise<boolean> {
    const now = toMySqlDatetime();
    const res = await executeSql(
      'UPDATE users SET deleted_at = COALESCE(deleted_at, ?), token_version = token_version + 1, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [now, now, id]
    );
    return res.affectedRows > 0;
  },

  async restoreById(id: number): Promise<boolean> {
    const res = await executeSql(
      'UPDATE users SET deleted_at = NULL, updated_at = ? WHERE id = ? AND deleted_at IS NOT NULL',
      [toMySqlDatetime(), id]
    );
    return res.affectedRows > 0;
  },

  async countAll(): Promise<number> {
    const row = await queryOne<{ count: number }>(
      'SELECT COUNT(*) as count FROM users WHERE deleted_at IS NULL'
    );
    return Number(row?.count ?? 0);
  },
};
