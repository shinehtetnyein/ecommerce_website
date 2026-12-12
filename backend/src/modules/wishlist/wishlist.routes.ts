import { Router } from 'express';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { wishlistController } from './wishlist.controller.js';

export const wishlistRoutes = Router();

wishlistRoutes.get('/', asyncHandler(wishlistController.get));
wishlistRoutes.post(
  '/toggle',
  validateRequest({
    body: {
      productId: { required: true, type: 'integer', min: 1, label: 'Product ID' },
    },
  }),
  asyncHandler(wishlistController.toggle)
);
