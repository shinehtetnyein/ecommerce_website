import { Router } from 'express';
import { wishlistController } from '../controllers/wishlistController.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { validateRequest } from '../middleware/validate.js';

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
