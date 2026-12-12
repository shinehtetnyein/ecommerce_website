import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { couponsService } from './coupons.service.js';

export const couponsController = {
  async list(_req: Request, res: Response): Promise<void> {
    const coupons = await couponsService.listActiveCoupons();
    sendSuccess(res, { coupons });
  },

  async validate(req: Request, res: Response): Promise<void> {
    const code = String(req.body?.code || '');
    const subtotal = Number(req.body?.subtotal || 0);
    const result = await couponsService.evaluatePromo(code, subtotal);
    sendSuccess(res, result);
  },
};
