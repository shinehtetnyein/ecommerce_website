import { Router } from 'express';
import { queryOne } from '../db/client.js';
import { attachOptionalAuth } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { globalApiRateLimiter } from '../middleware/rateLimiter.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { accountRoutes } from './accountRoutes.js';
import { adminRoutes } from './adminRoutes.js';
import { authRoutes } from './authRoutes.js';
import { cartRoutes } from './cartRoutes.js';
import { contactRoutes } from './contactRoutes.js';
import { orderRoutes } from './orderRoutes.js';
import { productRoutes } from './productRoutes.js';
import { wishlistRoutes } from './wishlistRoutes.js';

export const apiRouter = Router();

apiRouter.use(globalApiRateLimiter);
apiRouter.use(attachOptionalAuth);

apiRouter.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const dbCheck = await queryOne<{ ok: number }>('SELECT 1 AS ok');
    sendSuccess(res, {
      status: 'ok',
      database: dbCheck?.ok === 1 ? 'connected' : 'degraded',
      apiVersion: 'v1',
      timestamp: new Date().toISOString(),
    });
  })
);

apiRouter.use('/products', productRoutes);
apiRouter.use('/cart', cartRoutes);
apiRouter.use('/wishlist', wishlistRoutes);
apiRouter.use('/orders', orderRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/account', accountRoutes);
apiRouter.use('/contact', contactRoutes);
apiRouter.use('/admin', adminRoutes);

apiRouter.use((_req, _res, next) => {
  next(new AppError(404, 'API endpoint not found.', 'ENDPOINT_NOT_FOUND'));
});
