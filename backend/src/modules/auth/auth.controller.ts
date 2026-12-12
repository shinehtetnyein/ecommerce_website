import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString } from '../../shared/utils/validation.js';
import { authService } from './auth.service.js';

export const authController = {
  async me(req: Request, res: Response): Promise<void> {
    if (!req.authUser) {
      sendSuccess(res, { user: null });
      return;
    }
    const fullUser = await authService.getSessionUser(req.authUser.id);
    if (!fullUser || fullUser.status === 'suspended') {
      delete req.session.user;
      sendSuccess(res, { user: null });
      return;
    }
    sendSuccess(res, { user: fullUser });
  },

  async login(req: Request, res: Response): Promise<void> {
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const password = String(req.body?.password || '');
    const guestKey = req.session.guestId ? `guest:${req.session.guestId}` : null;

    const result = await authService.login(email, password, guestKey);
    req.session.user = {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      role: result.user.role,
      tokenVersion: result.tokenVersion,
    };
    sendSuccess(res, {
      user: result.user,
      token: result.token,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
    });
  },

  async register(req: Request, res: Response): Promise<void> {
    const guestKey = req.session.guestId ? `guest:${req.session.guestId}` : null;
    const result = await authService.register({
      name: asTrimmedString(req.body?.name),
      email: asTrimmedString(req.body?.email),
      password: String(req.body?.password || ''),
      passwordConfirmation: String(req.body?.password_confirmation || ''),
      guestKey,
    });

    req.session.user = {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      role: result.user.role,
      tokenVersion: result.tokenVersion,
    };
    sendSuccess(
      res,
      {
        user: result.user,
        token: result.token,
        tokenType: result.tokenType,
        expiresIn: result.expiresIn,
        ...(result.verificationPreviewUrl
          ? {
              verificationPreviewUrl: result.verificationPreviewUrl,
              devVerificationToken: result.devVerificationToken,
            }
          : {}),
      },
      201
    );
  },

  logout(req: Request, res: Response): void {
    delete req.session.user;
    sendSuccess(res, { ok: true });
  },

  async logoutAll(req: Request, res: Response): Promise<void> {
    await authService.logoutAllSessions(req.authUser!.id);
    delete req.session.user;
    sendSuccess(res, { ok: true, message: 'Signed out from all active sessions and tokens.' });
  },

  async forgotPassword(req: Request, res: Response): Promise<void> {
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const result = await authService.forgotPassword(email);
    sendSuccess(res, result);
  },

  async resetPassword(req: Request, res: Response): Promise<void> {
    const result = await authService.resetPassword({
      token: asTrimmedString(req.body?.token),
      password: String(req.body?.password || ''),
      passwordConfirmation: String(
        req.body?.password_confirmation ?? req.body?.passwordConfirmation ?? ''
      ),
    });
    sendSuccess(res, result);
  },

  async verifyEmail(req: Request, res: Response): Promise<void> {
    const token = asTrimmedString(req.body?.token ?? req.query?.token);
    const result = await authService.verifyEmail(token);
    if (req.session.user && req.session.user.id === result.user.id) {
      req.session.user.email = result.user.email;
    }
    sendSuccess(res, result);
  },

  async resendVerification(req: Request, res: Response): Promise<void> {
    const result = await authService.resendVerification(req.authUser!.id);
    sendSuccess(res, result);
  },
};
