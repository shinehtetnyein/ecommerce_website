import type { Request, Response } from 'express';
import { FREE_SHIPPING_THRESHOLD } from '../../shared/constants/index.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { shippingService } from './shipping.service.js';

export const shippingController = {
  options(req: Request, res: Response): void {
    const subtotal = Number(req.query.subtotal || 0);
    sendSuccess(res, {
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      options: shippingService.getShippingOptions(Number.isNaN(subtotal) ? 0 : subtotal),
    });
  },
};
