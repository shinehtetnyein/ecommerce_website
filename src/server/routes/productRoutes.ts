import { Router } from 'express';
import { productController } from '../controllers/productController.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { validateRequest } from '../middleware/validate.js';

export const productRoutes = Router();

productRoutes.get('/', asyncHandler(productController.list));
productRoutes.get(
  '/:id/reviews',
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Product ID' } },
  }),
  asyncHandler(productController.listReviews)
);
productRoutes.get(
  '/:id',
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Product ID' } },
  }),
  asyncHandler(productController.detail)
);
productRoutes.post(
  '/:id/reviews',
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Product ID' } },
    body: {
      rating: { required: true, type: 'number', min: 1, max: 5, label: 'Rating' },
      title: { required: true, type: 'string', minLength: 2, maxLength: 200, label: 'Review title' },
      comment: { required: true, type: 'string', minLength: 3, maxLength: 2000, label: 'Comment' },
    },
  }),
  asyncHandler(productController.createReview)
);
