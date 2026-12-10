export type UserRole = 'customer' | 'vip';

export type AccountStatus = 'active' | 'suspended';

export type AdminRole = 'super_admin' | 'manager' | 'inventory_clerk' | 'support';

export const ADMIN_ROLE_VALUES: readonly AdminRole[] = [
  'super_admin',
  'manager',
  'inventory_clerk',
  'support',
];

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  manager: 'Store Manager',
  inventory_clerk: 'Inventory Clerk',
  support: 'Support Specialist',
};

export type Permission =
  | 'dashboard:read'
  | 'orders:read'
  | 'orders:update'
  | 'products:read'
  | 'products:write'
  | 'products:delete'
  | 'customers:read'
  | 'customers:manage'
  | 'customers:delete'
  | 'messages:read'
  | 'messages:delete'
  | 'admins:manage';

export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  super_admin: [
    'dashboard:read',
    'orders:read',
    'orders:update',
    'products:read',
    'products:write',
    'products:delete',
    'customers:read',
    'customers:manage',
    'customers:delete',
    'messages:read',
    'messages:delete',
    'admins:manage',
  ],
  manager: [
    'dashboard:read',
    'orders:read',
    'orders:update',
    'products:read',
    'products:write',
    'products:delete',
    'customers:read',
    'customers:manage',
    'messages:read',
    'messages:delete',
  ],
  inventory_clerk: [
    'dashboard:read',
    'products:read',
    'products:write',
  ],
  support: [
    'dashboard:read',
    'orders:read',
    'orders:update',
    'customers:read',
    'messages:read',
    'messages:delete',
  ],
};

export function getPermissionsForRole(role: AdminRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(
  permissions: readonly Permission[] | undefined,
  required: Permission
): boolean {
  return Boolean(permissions?.includes(required));
}
