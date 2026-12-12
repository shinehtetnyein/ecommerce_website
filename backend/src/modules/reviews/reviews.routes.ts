import { Router } from 'express';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { reviewsController } from './reviews.controller.js';

export const reviewsRoutes = Router();

reviewsRoutes.get(
  '/product/:productId',
  validateRequest({
    params: { productId: { required: true, type: 'integer', min: 1, label: 'Product ID' } },
  }),
  asyncHandler(reviewsController.listForProduct)
);
reviewsRoutes.post(
  '/product/:productId',
  validateRequest({
    params: { productId: { required: true, type: 'integer', min: 1, label: 'Product ID' } },
    body: {
      rating: { required: true, type: 'number', min: 1, max: 5, label: 'Rating' },
      title: { required: true, type: 'string', minLength: 2, maxLength: 200, label: 'Review title' },
      comment: { required: true, type: 'string', minLength: 3, maxLength: 2000, label: 'Comment' },
    },
  }),
  asyncHandler(reviewsController.createForProduct)
);
