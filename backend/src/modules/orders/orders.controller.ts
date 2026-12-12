import type { Request, Response } from 'express';
import { getOwnerContext } from '../../middlewares/authenticate.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString } from '../../shared/utils/validation.js';
import { checkoutController } from '../checkout/checkout.controller.js';
import { ordersService } from './orders.service.js';

export const ordersController = {
  checkout: checkoutController.placeOrder,

  async list(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const result = await ordersService.listCustomerOrders(userId, ownerKey, {
      q: req.query.q ? String(req.query.q) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
      sort: req.query.sort ? String(req.query.sort) : undefined,
      page: req.query.page ?? '1',
      limit: req.query.limit ?? '10',
    });
    sendSuccess(res, result);
  },

  async track(req: Request, res: Response): Promise<void> {
    const orderId = asTrimmedString(req.query.orderId).toUpperCase();
    const email = asTrimmedString(req.query.email).toLowerCase();
    sendSuccess(res, { order: await ordersService.trackOrder(orderId, email) });
  },

  async cancel(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const orderId = String(req.params.orderId);
    sendSuccess(res, { order: await ordersService.cancelOrder(orderId, ownerKey, userId) });
  },
};
