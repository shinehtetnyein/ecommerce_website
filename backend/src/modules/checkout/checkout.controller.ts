import type { Request, Response } from 'express';
import { getOwnerContext } from '../../middlewares/authenticate.js';
import type { PaymentMethod } from '../../shared/types/index.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString, parseDeliveryMethod } from '../../shared/utils/validation.js';
import { checkoutService } from './checkout.service.js';

export const checkoutController = {
  async placeOrder(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const body = req.body || {};
    const headerIdempotencyKey = req.header('idempotency-key')?.trim();

    const order = await checkoutService.placeOrder({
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
};
