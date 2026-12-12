import { Router } from 'express';
import { requireUserApi } from '../../middlewares/authenticate.js';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { idempotent } from '../../middlewares/idempotency.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { checkoutValidation } from '../checkout/checkout.routes.js';
import { ordersController } from './orders.controller.js';

export const ordersRoutes = Router();

ordersRoutes.post(
  '/checkout',
  requireUserApi,
  checkoutValidation,
  idempotent(),
  asyncHandler(ordersController.checkout)
);
ordersRoutes.get('/', asyncHandler(ordersController.list));
ordersRoutes.get(
  '/track',
  validateRequest({
    query: {
      orderId: { required: true, type: 'string', minLength: 4, label: 'Order ID' },
      email: { required: true, type: 'email', label: 'Email' },
    },
  }),
  asyncHandler(ordersController.track)
);
ordersRoutes.post('/:orderId/cancel', idempotent(), asyncHandler(ordersController.cancel));
