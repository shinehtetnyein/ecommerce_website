import type { Request, Response } from 'express';
import { getOwnerContext } from '../../middlewares/authenticate.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import {
  asTrimmedString,
  parseDeliveryMethod,
  parseIntParam,
} from '../../shared/utils/validation.js';
import { cartService } from './cart.service.js';

export const cartController = {
  async get(req: Request, res: Response): Promise<void> {
    const { ownerKey } = getOwnerContext(req);
    const deliveryMethod = parseDeliveryMethod(req.query.deliveryMethod);
    const promoCode = String(req.query.promoCode || '');
    sendSuccess(res, await cartService.getSummary(ownerKey, deliveryMethod, promoCode));
  },

  async add(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const productId = Number.parseInt(String(req.body?.productId), 10);
    const qty = Number.parseInt(String(req.body?.qty ?? '1'), 10);
    const color = asTrimmedString(req.body?.color);

    const summary = await cartService.addItem(ownerKey, userId, productId, color, qty);
    sendSuccess(res, summary, 201);
  },

  async updateQty(req: Request, res: Response): Promise<void> {
    const { ownerKey } = getOwnerContext(req);
    const cartItemId = parseIntParam(req.params.id, 'cart item ID');
    const qty = Number.parseInt(String(req.body?.qty), 10);
    const deliveryMethod = parseDeliveryMethod(req.body?.deliveryMethod);
    const promoCode = String(req.body?.promoCode || '');

    sendSuccess(
      res,
      await cartService.updateItemQty(ownerKey, cartItemId, qty, deliveryMethod, promoCode)
    );
  },

  async remove(req: Request, res: Response): Promise<void> {
    const { ownerKey } = getOwnerContext(req);
    const cartItemId = parseIntParam(req.params.id, 'cart item ID');
    sendSuccess(res, await cartService.removeItem(ownerKey, cartItemId));
  },
};
