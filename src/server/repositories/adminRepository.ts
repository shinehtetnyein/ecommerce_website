import {
  getPermissionsForRole,
  type AccountStatus,
  type AdminRole,
} from '../../shared/permissions.js';
import type { AdminUser } from '../../shared/types.js';
import { executeSql, queryOne, queryRows, toIsoString, toMySqlDatetime } from '../db/client.js';

interface AdminRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: AdminRole;
  status: AccountStatus;
  token_version: number;
  failed_login_attempts: number;
  locked_until: Date | string | null;
  last_login_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  deleted_at: Date | string | null;
}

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

function mapAdmin(row: Pick<AdminRow, 'id' | 'name' | 'email' | 'role' | 'status'>): AdminUser {
  const role: AdminRole = row.role ?? 'super_admin';
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role,
    status: row.status ?? 'active',
    permissions: getPermissionsForRole(role),
  };
}

export const adminRepository = {
  async findById(id: number): Promise<AdminUser | null> {
    const row = await queryOne<AdminRow>(
      'SELECT * FROM admins WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    return row ? mapAdmin(row) : null;
  },

  async getAuthState(id: number): Promise<AdminAuthState | null> {
    const row = await queryOne<{
      id: number;
      name: string;
      email: string;
      role: AdminRole;
      status: AccountStatus;
      token_version: number;
      deleted_at: Date | string | null;
    }>(
      'SELECT id, name, email, role, status, token_version, deleted_at FROM admins WHERE id = ?',
      [id]
    );
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role ?? 'super_admin',
      status: row.status ?? 'active',
      tokenVersion: Number(row.token_version ?? 1),
      deletedAt: row.deleted_at ? toIsoString(row.deleted_at) : null,
    };
  },

  async findByEmail(email: string, includeDeleted = false): Promise<AdminWithPassword | null> {
    const sql = includeDeleted
      ? 'SELECT * FROM admins WHERE LOWER(email) = LOWER(?)'
      : 'SELECT * FROM admins WHERE LOWER(email) = LOWER(?) AND deleted_at IS NULL';
    const row = await queryOne<AdminRow>(sql, [email]);
    if (!row) return null;
    return {
      ...mapAdmin(row),
      passwordHash: row.password_hash,
      tokenVersion: Number(row.token_version ?? 1),
      failedLoginAttempts: Number(row.failed_login_attempts ?? 0),
      lockedUntil: row.locked_until ? toIsoString(row.locked_until) : null,
      deletedAt: row.deleted_at ? toIsoString(row.deleted_at) : null,
    };
  },

  async listAll(): Promise<AdminUser[]> {
    const rows = await queryRows<AdminRow>(
      'SELECT * FROM admins WHERE deleted_at IS NULL ORDER BY id ASC'
    );
    return rows.map(mapAdmin);
  },

  async emailExists(email: string, excludeAdminId?: number): Promise<boolean> {
    const row = excludeAdminId
      ? await queryOne<{ id: number }>(
          'SELECT id FROM admins WHERE LOWER(email) = LOWER(?) AND id != ?',
          [email, excludeAdminId]
        )
      : await queryOne<{ id: number }>('SELECT id FROM admins WHERE LOWER(email) = LOWER(?)', [
          email,
        ]);
    return Boolean(row);
  },

  async create(
    name: string,
    email: string,
    passwordHash: string,
    role: AdminRole = 'manager'
  ): Promise<AdminUser> {
    const now = toMySqlDatetime();
    const res = await executeSql(
      `INSERT INTO admins
       (name, email, password_hash, role, status, token_version, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'active', 1, ?, ?)`,
      [name, email, passwordHash, role, now, now]
    );
    return (await this.findById(res.insertId))!;
  },

  async update(
    id: number,
    name: string,
    email: string,
    passwordHash?: string
  ): Promise<AdminUser | null> {
    const now = toMySqlDatetime();
    if (passwordHash) {
      await executeSql(
        'UPDATE admins SET name = ?, email = ?, password_hash = ?, token_version = token_version + 1, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
        [name, email, passwordHash, now, id]
      );
    } else {
      await executeSql(
        'UPDATE admins SET name = ?, email = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
        [name, email, now, id]
      );
    }
    return this.findById(id);
  },

  async updateRoleOrStatus(
    id: number,
    patch: { role?: AdminRole; status?: AccountStatus }
  ): Promise<AdminUser | null> {
    const existing = await queryOne<AdminRow>(
      'SELECT * FROM admins WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    if (!existing) return null;
    const nextRole = patch.role ?? existing.role;
    const nextStatus = patch.status ?? existing.status;
    const bumpToken =
      nextStatus === 'suspended' || nextRole !== existing.role
        ? ', token_version = token_version + 1'
        : '';
    await executeSql(
      `UPDATE admins SET role = ?, status = ?, updated_at = ?${bumpToken} WHERE id = ?`,
      [nextRole, nextStatus, toMySqlDatetime(), id]
    );
    return this.findById(id);
  },

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    await executeSql(
      'UPDATE admins SET password_hash = ?, token_version = token_version + 1, failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [passwordHash, toMySqlDatetime(), id]
    );
  },

  async incrementTokenVersion(id: number): Promise<number> {
    await executeSql(
      'UPDATE admins SET token_version = token_version + 1, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      [toMySqlDatetime(), id]
    );
    const state = await this.getAuthState(id);
    return state?.tokenVersion ?? 1;
  },

  async recordLoginFailure(
    id: number,
    maxAttempts: number,
    lockoutMs: number
  ): Promise<{ failedAttempts: number; lockedUntil: string | null }> {
    const row = await queryOne<{ failed_login_attempts: number }>(
      'SELECT failed_login_attempts FROM admins WHERE id = ?',
      [id]
    );
    const nextAttempts = Number(row?.failed_login_attempts ?? 0) + 1;
    const lockedUntilDate =
      nextAttempts >= maxAttempts ? new Date(Date.now() + lockoutMs) : null;
    await executeSql(
      'UPDATE admins SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?',
      [nextAttempts, lockedUntilDate ? toMySqlDatetime(lockedUntilDate) : null, toMySqlDatetime(), id]
    );
    return {
      failedAttempts: nextAttempts,
      lockedUntil: lockedUntilDate ? lockedUntilDate.toISOString() : null,
    };
  },

  async recordLoginSuccess(id: number): Promise<void> {
    const now = toMySqlDatetime();
    await executeSql(
      'UPDATE admins SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );
  },
};
