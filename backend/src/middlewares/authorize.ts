import type { RequestHandler } from 'express';
import {
  hasPermission,
  type AdminRole,
  type Permission,
  type UserRole,
} from '../shared/constants/permissions.js';
import { AppError } from '../shared/errors/AppError.js';
import { requireAdminApi, requireUserApi } from './authenticate.js';

export function requireUserRole(...allowedRoles: UserRole[]): RequestHandler {
  return async (req, res, next) => {
    await requireUserApi(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      if (!req.authUser || !allowedRoles.includes(req.authUser.role)) {
        next(new AppError(403, 'You do not have permission for this action.', 'FORBIDDEN'));
        return;
      }
      next();
    });
  };
}

export function requirePermission(permission: Permission): RequestHandler {
  return async (req, res, next) => {
    await requireAdminApi(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      if (!req.authAdmin || !hasPermission(req.authAdmin.permissions, permission)) {
        next(
          new AppError(
            403,
            `Forbidden: missing required permission (${permission}).`,
            'FORBIDDEN'
          )
        );
        return;
      }
      next();
    });
  };
}

export function requireAdminRole(...allowedRoles: AdminRole[]): RequestHandler {
  return async (req, res, next) => {
    await requireAdminApi(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      if (!req.authAdmin || !allowedRoles.includes(req.authAdmin.role)) {
        next(
          new AppError(
            403,
            `Forbidden: requires role (${allowedRoles.join(' | ')}).`,
            'FORBIDDEN'
          )
        );
        return;
      }
      next();
    });
  };
}
