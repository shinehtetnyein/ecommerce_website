import bcrypt from 'bcryptjs';
import type { User } from '../../shared/types.js';
import { IS_PRODUCTION, JWT_TTL_SECONDS } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { authTokenRepository } from '../repositories/authTokenRepository.js';
import { cartRepository } from '../repositories/cartRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { wishlistRepository } from '../repositories/wishlistRepository.js';
import { isValidEmail } from '../utils/helpers.js';
import { signAuthJwt } from '../utils/jwt.js';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

async function mergeGuestData(guestKey: string | null, userId: number): Promise<void> {
  if (!guestKey) return;
  await cartRepository.mergeGuestCart(guestKey, userId);
  await wishlistRepository.mergeGuestWishlist(guestKey, userId);
}

function buildUserToken(user: {
  id: number;
  email: string;
  role: User['role'];
  tokenVersion: number;
}): string {
  return signAuthJwt({
    sub: user.id,
    type: 'user',
    email: user.email,
    role: user.role,
    tv: user.tokenVersion,
  });
}

export const authService = {
  async getSessionUser(userId: number): Promise<User | null> {
    return userRepository.findById(userId);
  },

  async login(
    email: string,
    password: string,
    guestKey: string | null
  ): Promise<{ user: User; token: string; tokenType: 'Bearer'; expiresIn: number; tokenVersion: number }> {
    if (!email || !password) {
      throw new AppError(400, 'Email and password are required.', 'VALIDATION_ERROR');
    }

    const authUser = await userRepository.findAuthByEmail(email, true);
    if (!authUser || authUser.deletedAt !== null) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (authUser.status === 'suspended') {
      throw new AppError(
        403,
        'Your account has been suspended. Please contact support.',
        'ACCOUNT_SUSPENDED'
      );
    }

    if (authUser.lockedUntil) {
      const remainingMs = new Date(authUser.lockedUntil).getTime() - Date.now();
      if (remainingMs > 0) {
        const remainingMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
        throw new AppError(
          423,
          `Account temporarily locked due to repeated failed sign-ins. Try again in ${remainingMinutes} minute(s).`,
          'ACCOUNT_LOCKED',
          { lockedUntil: authUser.lockedUntil }
        );
      }
    }

    const passwordValid = await bcrypt.compare(password, authUser.passwordHash);
    if (!passwordValid) {
      const failure = await userRepository.recordLoginFailure(
        authUser.id,
        MAX_LOGIN_ATTEMPTS,
        LOCKOUT_MS
      );
      if (failure.lockedUntil) {
        throw new AppError(
          423,
          'Too many failed login attempts. Account locked for 5 minutes.',
          'ACCOUNT_LOCKED',
          { lockedUntil: failure.lockedUntil }
        );
      }
      const attemptsLeft = MAX_LOGIN_ATTEMPTS - failure.failedAttempts;
      throw new AppError(
        401,
        attemptsLeft <= 2
          ? `Invalid email or password (${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining before temporary lockout).`
          : 'Invalid email or password.',
        'INVALID_CREDENTIALS'
      );
    }

    await userRepository.recordLoginSuccess(authUser.id);
    await mergeGuestData(guestKey, authUser.id);

    const refreshed = (await userRepository.findAuthById(authUser.id))!;
    const {
      passwordHash: _hash,
      tokenVersion,
      failedLoginAttempts: _f,
      lockedUntil: _l,
      deletedAt: _d,
      ...user
    } = refreshed;

    const token = buildUserToken({
      id: user.id,
      email: user.email,
      role: user.role,
      tokenVersion,
    });

    return {
      user,
      token,
      tokenType: 'Bearer',
      expiresIn: JWT_TTL_SECONDS,
      tokenVersion,
    };
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
    passwordConfirmation: string;
    guestKey: string | null;
  }): Promise<{
    user: User;
    token: string;
    tokenType: 'Bearer';
    expiresIn: number;
    tokenVersion: number;
    verificationPreviewUrl?: string;
    devVerificationToken?: string;
  }> {
    if (!input.name || !input.email || !input.password) {
      throw new AppError(400, 'Name, email, and password are required.', 'VALIDATION_ERROR');
    }
    if (!isValidEmail(input.email)) {
      throw new AppError(400, 'Please enter a valid email address.', 'VALIDATION_ERROR');
    }
    if (input.password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters.', 'VALIDATION_ERROR');
    }
    if (input.password !== input.passwordConfirmation) {
      throw new AppError(400, 'Passwords do not match.', 'VALIDATION_ERROR');
    }
    if (await userRepository.emailExists(input.email)) {
      throw new AppError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const created = await userRepository.create(input.name, input.email, passwordHash, {
      verified: false,
    });
    await mergeGuestData(input.guestKey, created.id);

    const verification = await authTokenRepository.issueToken({
      subjectType: 'user',
      subjectId: created.id,
      purpose: 'email_verification',
      ttlMinutes: 24 * 60,
    });

    const refreshed = (await userRepository.findAuthById(created.id))!;
    const {
      passwordHash: _hash,
      tokenVersion,
      failedLoginAttempts: _f,
      lockedUntil: _l,
      deletedAt: _d,
      ...user
    } = refreshed;

    const token = buildUserToken({
      id: user.id,
      email: user.email,
      role: user.role,
      tokenVersion,
    });

    return {
      user,
      token,
      tokenType: 'Bearer',
      expiresIn: JWT_TTL_SECONDS,
      tokenVersion,
      ...(IS_PRODUCTION
        ? {}
        : {
            verificationPreviewUrl: `/verify-email?token=${verification.rawToken}`,
            devVerificationToken: verification.rawToken,
          }),
    };
  },

  async forgotPassword(email: string): Promise<{
    message: string;
    previewUrl?: string;
    devToken?: string;
    expiresAt?: string;
  }> {
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      throw new AppError(400, 'Please enter a valid email address.', 'VALIDATION_ERROR');
    }

    const message =
      'If an active account matches this email address, password reset instructions have been generated.';

    const user = await userRepository.findAuthByEmail(cleanEmail, false);
    if (!user || user.status === 'suspended') {
      return { message };
    }

    const issued = await authTokenRepository.issueToken({
      subjectType: 'user',
      subjectId: user.id,
      purpose: 'password_reset',
      ttlMinutes: 30,
    });

    if (IS_PRODUCTION) {
      return { message };
    }

    return {
      message,
      previewUrl: `/reset-password?token=${issued.rawToken}`,
      devToken: issued.rawToken,
      expiresAt: issued.expiresAt,
    };
  },

  async resetPassword(input: {
    token: string;
    password: string;
    passwordConfirmation: string;
  }): Promise<{ message: string }> {
    const rawToken = input.token.trim();
    if (!rawToken) {
      throw new AppError(400, 'Reset token is required.', 'VALIDATION_ERROR');
    }
    if (input.password.length < 6) {
      throw new AppError(400, 'New password must be at least 6 characters.', 'VALIDATION_ERROR');
    }
    if (input.password !== input.passwordConfirmation) {
      throw new AppError(400, 'Passwords do not match.', 'VALIDATION_ERROR');
    }

    const consumed = await authTokenRepository.consumeToken(rawToken, 'password_reset');
    if (!consumed || consumed.subjectType !== 'user') {
      throw new AppError(
        400,
        'Password reset link is invalid or has expired.',
        'INVALID_RESET_TOKEN'
      );
    }

    const user = await userRepository.findAuthById(consumed.subjectId);
    if (!user) {
      throw new AppError(404, 'Account not found or no longer active.', 'NOT_FOUND');
    }

    const nextHash = await bcrypt.hash(input.password, 10);
    await userRepository.updatePassword(consumed.subjectId, nextHash);
    return { message: 'Your password has been reset. You can now sign in with your new password.' };
  },

  async verifyEmail(rawToken: string): Promise<{ user: User; message: string }> {
    const clean = rawToken.trim();
    if (!clean) {
      throw new AppError(400, 'Verification token is required.', 'VALIDATION_ERROR');
    }

    const consumed = await authTokenRepository.consumeToken(clean, 'email_verification');
    if (!consumed || consumed.subjectType !== 'user') {
      throw new AppError(
        400,
        'Email verification link is invalid or has expired.',
        'INVALID_VERIFICATION_TOKEN'
      );
    }

    const user = await userRepository.markEmailVerified(consumed.subjectId);
    if (!user) {
      throw new AppError(404, 'Account not found or no longer active.', 'NOT_FOUND');
    }

    return {
      user,
      message: 'Your email address has been verified.',
    };
  },

  async resendVerification(userId: number): Promise<{
    alreadyVerified: boolean;
    message: string;
    previewUrl?: string;
    devToken?: string;
    expiresAt?: string;
  }> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.', 'NOT_FOUND');
    }
    if (user.emailVerified) {
      return {
        alreadyVerified: true,
        message: 'Your email address is already verified.',
      };
    }

    const issued = await authTokenRepository.issueToken({
      subjectType: 'user',
      subjectId: user.id,
      purpose: 'email_verification',
      ttlMinutes: 24 * 60,
    });

    return {
      alreadyVerified: false,
      message: 'A new email verification link has been generated.',
      ...(IS_PRODUCTION
        ? {}
        : {
            previewUrl: `/verify-email?token=${issued.rawToken}`,
            devToken: issued.rawToken,
            expiresAt: issued.expiresAt,
          }),
    };
  },

  async logoutAllSessions(userId: number): Promise<void> {
    await userRepository.incrementTokenVersion(userId);
  },
};
