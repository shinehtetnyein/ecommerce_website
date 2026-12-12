import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString, parseIntParam } from '../../shared/utils/validation.js';
import { usersService } from './users.service.js';

export const usersController = {
  async getProfile(req: Request, res: Response): Promise<void> {
    const user = await usersService.getProfile(req.authUser!.id);
    sendSuccess(res, { user });
  },

  async updateProfile(req: Request, res: Response): Promise<void> {
    const user = await usersService.updateProfile(
      req.authUser!.id,
      asTrimmedString(req.body?.name),
      asTrimmedString(req.body?.email),
      asTrimmedString(req.body?.phone)
    );
    if (req.session.user) {
      req.session.user = {
        ...req.session.user,
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      };
    }
    sendSuccess(res, { user });
  },

  async changePassword(req: Request, res: Response): Promise<void> {
    const result = await usersService.changePassword(
      req.authUser!.id,
      String(req.body?.currentPassword || ''),
      String(req.body?.newPassword || '')
    );
    if (req.session.user) {
      req.session.user = {
        ...req.session.user,
        tokenVersion: result.tokenVersion,
      };
    }
    sendSuccess(res, {
      ok: true,
      user: result.user,
      token: result.token,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
    });
  },

  async addAddress(req: Request, res: Response): Promise<void> {
    const body = req.body || {};
    const addresses = await usersService.addAddress(req.authUser!.id, {
      label: asTrimmedString(body.label),
      recipient: asTrimmedString(body.recipient),
      phone: asTrimmedString(body.phone),
      address: asTrimmedString(body.address),
      city: asTrimmedString(body.city),
      region: asTrimmedString(body.region),
      postalCode: asTrimmedString(body.postalCode),
      isDefault: Boolean(body.isDefault),
    });
    sendSuccess(res, { addresses }, 201);
  },

  async removeAddress(req: Request, res: Response): Promise<void> {
    const addressId = parseIntParam(req.params.id, 'address ID');
    const addresses = await usersService.removeAddress(req.authUser!.id, addressId);
    sendSuccess(res, { addresses });
  },
};
