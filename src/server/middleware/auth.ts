import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import {
  hasPermission,
  type AccountStatus,
  type AdminRole,
  type Permission,
  type UserRole,
} from '../../shared/permissions.js';
import type { AdminUser } from '../../shared/types.js';
import { adminRepository } from '../repositories/adminRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { verifyAuthJwt } from '../utils/jwt.js';
import { AppError } from './errorHandler.js';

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

declare module 'express-session' {
  interface SessionData {
    guestId?: string;
    user?: {
      id: number;
      name: string;
      email: string;
      role: UserRole;
      tokenVersion: number;
    };
    admin?: AdminUser & {
      tokenVersion: number;
    };
  }
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUserContext;
      authAdmin?: AuthenticatedAdminContext;
      _authResolved?: boolean;
      _userAuthError?: AppError;
      _adminAuthError?: AppError;
    }
  }
}

export interface OwnerContext {
  ownerKey: string;
  userId: number | null;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export async function resolveRequestAuth(req: Request): Promise<void> {
  if (req._authResolved) return;
  req._authResolved = true;

  const bearer = extractBearerToken(req);
  if (bearer) {
    const payload = verifyAuthJwt(bearer);
    if (!payload) {
      const invalidErr = new AppError(401, 'Invalid or expired bearer token.', 'INVALID_TOKEN');
      req._userAuthError = invalidErr;
      req._adminAuthError = invalidErr;
      return;
    }

    if (payload.type === 'user') {
      const state = await userRepository.getAuthState(payload.sub);
      if (!state || state.deletedAt !== null) {
        req._userAuthError = new AppError(401, 'Account not found or deactivated.', 'SESSION_REVOKED');
        return;
      }
      if (state.status === 'suspended') {
        req._userAuthError = new AppError(
          403,
          'Your account has been suspended. Please contact support.',
          'ACCOUNT_SUSPENDED'
        );
        return;
      }
      if (state.tokenVersion !== payload.tv) {
        req._userAuthError = new AppError(
          401,
          'Token has been revoked. Please sign in again.',
          'TOKEN_REVOKED'
        );
        return;
      }
      req.authUser = {
        id: state.id,
        name: state.name,
        email: state.email,
        role: state.role,
        status: state.status,
        emailVerified: state.emailVerified,
        tokenVersion: state.tokenVersion,
        via: 'bearer',
      };
      return;
    }

    if (payload.type === 'admin') {
      const state = await adminRepository.getAuthState(payload.sub);
      if (!state || state.deletedAt !== null) {
        req._adminAuthError = new AppError(401, 'Admin account unavailable.', 'SESSION_REVOKED');
        return;
      }
      if (state.status === 'suspended') {
        req._adminAuthError = new AppError(
          403,
          'This admin account has been suspended.',
          'ACCOUNT_SUSPENDED'
        );
        return;
      }
      if (state.tokenVersion !== payload.tv) {
        req._adminAuthError = new AppError(
          401,
          'Admin token has been revoked. Please sign in again.',
          'TOKEN_REVOKED'
        );
        return;
      }
      const hydrated = await adminRepository.findById(state.id);
      if (!hydrated) {
        req._adminAuthError = new AppError(401, 'Admin account unavailable.', 'SESSION_REVOKED');
        return;
      }
      req.authAdmin = {
        ...hydrated,
        tokenVersion: state.tokenVersion,
        via: 'bearer',
      };
      return;
    }
  }

  if (req.session.user) {
    const state = await userRepository.getAuthState(req.session.user.id);
    const expectedTv = req.session.user.tokenVersion ?? state?.tokenVersion ?? 1;
    if (!state || state.deletedAt !== null) {
      delete req.session.user;
      req._userAuthError = new AppError(401, 'Session expired. Please sign in again.', 'SESSION_REVOKED');
    } else if (state.status === 'suspended') {
      delete req.session.user;
      req._userAuthError = new AppError(
        403,
        'Your account has been suspended. Please contact support.',
        'ACCOUNT_SUSPENDED'
      );
    } else if (state.tokenVersion !== expectedTv) {
      delete req.session.user;
      req._userAuthError = new AppError(
        401,
        'Session was invalidated. Please sign in again.',
        'SESSION_REVOKED'
      );
    } else {
      req.session.user = {
        id: state.id,
        name: state.name,
        email: state.email,
        role: state.role,
        tokenVersion: state.tokenVersion,
      };
      req.authUser = {
        id: state.id,
        name: state.name,
        email: state.email,
        role: state.role,
        status: state.status,
        emailVerified: state.emailVerified,
        tokenVersion: state.tokenVersion,
        via: 'session',
      };
    }
  }

  if (req.session.admin) {
    const state = await adminRepository.getAuthState(req.session.admin.id);
    const expectedTv = req.session.admin.tokenVersion ?? state?.tokenVersion ?? 1;
    if (!state || state.deletedAt !== null) {
      delete req.session.admin;
      req._adminAuthError = new AppError(401, 'Admin session expired.', 'SESSION_REVOKED');
    } else if (state.status === 'suspended') {
      delete req.session.admin;
      req._adminAuthError = new AppError(
        403,
        'This admin account has been suspended.',
        'ACCOUNT_SUSPENDED'
      );
    } else if (state.tokenVersion !== expectedTv) {
      delete req.session.admin;
      req._adminAuthError = new AppError(
        401,
        'Admin session invalidated. Please sign in again.',
        'SESSION_REVOKED'
      );
    } else {
      const hydrated = await adminRepository.findById(state.id);
      if (hydrated) {
        req.session.admin = { ...hydrated, tokenVersion: state.tokenVersion };
        req.authAdmin = {
          ...hydrated,
          tokenVersion: state.tokenVersion,
          via: 'session',
        };
      }
    }
  }
}

export async function attachOptionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await resolveRequestAuth(req);
    next();
  } catch (err) {
    next(err);
  }
}

export function getGuestKey(req: Request): string {
  if (!req.session.guestId) {
    req.session.guestId = crypto.randomUUID();
  }
  return `guest:${req.session.guestId}`;
}

export function getOwnerContext(req: Request): OwnerContext {
  if (req.authUser) {
    return {
      ownerKey: `user:${req.authUser.id}`,
      userId: req.authUser.id,
    };
  }
  if (req.session.user) {
    return {
      ownerKey: `user:${req.session.user.id}`,
      userId: req.session.user.id,
    };
  }
  return {
    ownerKey: getGuestKey(req),
    userId: null,
  };
}

export async function requireUserApi(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await resolveRequestAuth(req);
    if (!req.authUser) {
      next(req._userAuthError ?? new AppError(401, 'Sign in required.', 'UNAUTHORIZED'));
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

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

export async function requireAdminApi(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await resolveRequestAuth(req);
    if (!req.authAdmin) {
      next(
        req._adminAuthError ??
          new AppError(401, 'Admin authentication required.', 'UNAUTHORIZED')
      );
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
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
