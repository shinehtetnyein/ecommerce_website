import { Router } from 'express';
import { DELIVERY_METHOD_VALUES, PAYMENT_METHOD_VALUES } from '../../shared/constants.js';
import { orderController } from '../controllers/orderController.js';
import { requireUserApi } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { idempotent } from '../middleware/idempotency.js';
import { validateRequest } from '../middleware/validate.js';

export const orderRoutes = Router();

orderRoutes.post(
  '/checkout',
  requireUserApi,
  validateRequest({
    body: {
      customerName: { required: true, type: 'string', minLength: 2, maxLength: 200, label: 'Full name' },
      customerEmail: { required: true, type: 'email', label: 'Email' },
      phone: { required: true, type: 'string', minLength: 4, maxLength: 50, label: 'Phone' },
      address: { required: true, type: 'string', minLength: 3, maxLength: 255, label: 'Address' },
      city: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'City' },
      region: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'Region' },
      deliveryMethod: { type: 'enum', values: DELIVERY_METHOD_VALUES, label: 'Delivery method' },
      paymentMethod: {
        required: true,
        type: 'enum',
        values: PAYMENT_METHOD_VALUES,
        label: 'Payment method',
      },
    },
  }),
  idempotent(),
  asyncHandler(orderController.checkout)
);
orderRoutes.get('/', asyncHandler(orderController.list));
orderRoutes.get(
  '/track',
  validateRequest({
    query: {
      orderId: { required: true, type: 'string', minLength: 4, label: 'Order ID' },
      email: { required: true, type: 'email', label: 'Email' },
    },
  }),
  asyncHandler(orderController.track)
);
orderRoutes.post('/:orderId/cancel', idempotent(), asyncHandler(orderController.cancel));
