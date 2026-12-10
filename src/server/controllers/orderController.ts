import type { Request, Response } from 'express';
import type { PaymentMethod } from '../../shared/types.js';
import { getOwnerContext } from '../middleware/auth.js';
import { orderService } from '../services/orderService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asTrimmedString, parseDeliveryMethod } from '../utils/validation.js';

export const orderController = {
  async checkout(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const body = req.body || {};
    const headerIdempotencyKey = req.header('idempotency-key')?.trim();

    const order = await orderService.checkout({
      ownerKey,
      userId,
      customerName: asTrimmedString(body.customerName),
      customerEmail: asTrimmedString(body.customerEmail),
      phone: asTrimmedString(body.phone),
      address: asTrimmedString(body.address),
      city: asTrimmedString(body.city),
      region: asTrimmedString(body.region),
      postalCode: asTrimmedString(body.postalCode),
      deliveryMethod: parseDeliveryMethod(body.deliveryMethod),
      paymentMethod: body.paymentMethod as PaymentMethod,
      promoCode: body.promoCode ? String(body.promoCode) : undefined,
      idempotencyKey:
        headerIdempotencyKey || (body.idempotencyKey ? String(body.idempotencyKey) : undefined),
    });

    sendSuccess(res, { order }, 201);
  },

  async list(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const result = await orderService.listCustomerOrders(userId, ownerKey, {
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
    sendSuccess(res, { order: await orderService.trackOrder(orderId, email) });
  },

  async cancel(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const orderId = String(req.params.orderId);
    sendSuccess(res, { order: await orderService.cancelOrder(orderId, ownerKey, userId) });
  },
};
