import { Router } from 'express';
import { checkDatabaseHealth } from '../config/database.js';
import { attachOptionalAuth } from '../middlewares/authenticate.js';
import { asyncHandler } from '../middlewares/errorHandler.js';
import { globalApiRateLimiter } from '../middlewares/rateLimiter.js';
import { adminRoutes } from '../modules/admin/admin.routes.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { brandsRoutes } from '../modules/brands/brands.routes.js';
import { cartRoutes } from '../modules/cart/cart.routes.js';
import { categoriesRoutes } from '../modules/categories/categories.routes.js';
import { checkoutRoutes } from '../modules/checkout/checkout.routes.js';
import { contactRoutes } from '../modules/contact/contact.routes.js';
import { couponsRoutes } from '../modules/coupons/coupons.routes.js';
import { inventoryRoutes } from '../modules/inventory/inventory.routes.js';
import { ordersRoutes } from '../modules/orders/orders.routes.js';
import { paymentsRoutes } from '../modules/payments/payments.routes.js';
import { productsRoutes } from '../modules/products/products.routes.js';
import { reviewsRoutes } from '../modules/reviews/reviews.routes.js';
import { shippingRoutes } from '../modules/shipping/shipping.routes.js';
import { usersRoutes } from '../modules/users/users.routes.js';
import { wishlistRoutes } from '../modules/wishlist/wishlist.routes.js';
import { AppError } from '../shared/errors/AppError.js';
import { sendSuccess } from '../shared/utils/apiResponse.js';

export const apiRouter = Router();

apiRouter.use(globalApiRateLimiter);
apiRouter.use(attachOptionalAuth);

apiRouter.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const dbHealthy = await checkDatabaseHealth();
    sendSuccess(res, {
      status: 'ok',
      database: dbHealthy ? 'connected' : 'degraded',
      apiVersion: 'v1',
      timestamp: new Date().toISOString(),
    });
  })
);

apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', usersRoutes);
apiRouter.use('/account', usersRoutes);
apiRouter.use('/products', productsRoutes);
apiRouter.use('/categories', categoriesRoutes);
apiRouter.use('/brands', brandsRoutes);
apiRouter.use('/inventory', inventoryRoutes);
apiRouter.use('/cart', cartRoutes);
apiRouter.use('/wishlist', wishlistRoutes);
apiRouter.use('/checkout', checkoutRoutes);
apiRouter.use('/orders', ordersRoutes);
apiRouter.use('/payments', paymentsRoutes);
apiRouter.use('/shipping', shippingRoutes);
apiRouter.use('/reviews', reviewsRoutes);
apiRouter.use('/coupons', couponsRoutes);
apiRouter.use('/contact', contactRoutes);
apiRouter.use('/admin', adminRoutes);

apiRouter.use((_req, _res, next) => {
  next(new AppError(404, 'API endpoint not found.', 'ENDPOINT_NOT_FOUND'));
});
