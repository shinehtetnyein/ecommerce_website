import { Router } from 'express';
import { cartController } from '../controllers/cartController.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { validateRequest } from '../middleware/validate.js';

export const cartRoutes = Router();

cartRoutes.get('/', asyncHandler(cartController.get));
cartRoutes.post(
  '/',
  validateRequest({
    body: {
      productId: { required: true, type: 'integer', min: 1, label: 'Product ID' },
      qty: { type: 'integer', min: 1, max: 50, label: 'Quantity' },
    },
  }),
  asyncHandler(cartController.add)
);
cartRoutes.patch(
  '/:id',
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Cart item ID' } },
    body: {
      qty: { required: true, type: 'integer', min: 1, max: 50, label: 'Quantity' },
    },
  }),
  asyncHandler(cartController.updateQty)
);
cartRoutes.delete(
  '/:id',
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Cart item ID' } },
  }),
  asyncHandler(cartController.remove)
);
