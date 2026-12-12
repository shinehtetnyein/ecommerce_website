import { Router } from 'express';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { couponsController } from './coupons.controller.js';

export const couponsRoutes = Router();

couponsRoutes.get('/', asyncHandler(couponsController.list));
couponsRoutes.post(
  '/validate',
  validateRequest({
    body: {
      code: { required: true, type: 'string', minLength: 1, maxLength: 64, label: 'Promo code' },
      subtotal: { required: true, type: 'number', min: 0, label: 'Subtotal' },
    },
  }),
  asyncHandler(couponsController.validate)
);
