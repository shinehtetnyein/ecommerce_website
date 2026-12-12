import { Router } from 'express';
import { requireUserApi } from '../../middlewares/authenticate.js';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { idempotent } from '../../middlewares/idempotency.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { DELIVERY_METHOD_VALUES, PAYMENT_METHOD_VALUES } from '../../shared/constants/index.js';
import { checkoutController } from './checkout.controller.js';

export const checkoutValidation = validateRequest({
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
});

export const checkoutRoutes = Router();

checkoutRoutes.post(
  '/',
  requireUserApi,
  checkoutValidation,
  idempotent(),
  asyncHandler(checkoutController.placeOrder)
);
