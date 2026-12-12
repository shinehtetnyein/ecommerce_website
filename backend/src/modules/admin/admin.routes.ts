import { Router } from 'express';
import { uploadProductImage } from '../../config/upload.js';
import { requireAdminApi } from '../../middlewares/authenticate.js';
import { requirePermission } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { idempotent } from '../../middlewares/idempotency.js';
import { authAttemptRateLimiter } from '../../middlewares/rateLimiter.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { ORDER_STATUS_VALUES, PAYMENT_STATUS_VALUES } from '../../shared/constants/index.js';
import { ADMIN_ROLE_VALUES } from '../../shared/constants/permissions.js';
import { adminController } from './admin.controller.js';

export const adminRoutes = Router();

adminRoutes.get('/me', asyncHandler(adminController.me));
adminRoutes.post(
  '/login',
  authAttemptRateLimiter,
  validateRequest({
    body: {
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, type: 'string', minLength: 1, label: 'Password' },
    },
  }),
  asyncHandler(adminController.login)
);
adminRoutes.post('/logout', asyncHandler(adminController.logout));

adminRoutes.use(requireAdminApi);
adminRoutes.get(
  '/dashboard',
  requirePermission('dashboard:read'),
  asyncHandler(adminController.dashboard)
);
adminRoutes.get('/orders', requirePermission('orders:read'), asyncHandler(adminController.listOrders));
adminRoutes.patch(
  '/orders/:orderId/status',
  requirePermission('orders:update'),
  validateRequest({
    body: {
      order_status: { type: 'enum', values: ORDER_STATUS_VALUES, label: 'Order status' },
      paymentStatus: { type: 'enum', values: PAYMENT_STATUS_VALUES, label: 'Payment status' },
    },
  }),
  asyncHandler(adminController.updateOrderStatus)
);
adminRoutes.get(
  '/products',
  requirePermission('products:read'),
  asyncHandler(adminController.listProducts)
);
adminRoutes.post(
  '/products',
  requirePermission('products:write'),
  uploadProductImage.single('img_name'),
  validateRequest({
    body: {
      name: { required: true, type: 'string', minLength: 2, maxLength: 255, label: 'Product name' },
      category: { required: true, type: 'string', minLength: 2, maxLength: 100, label: 'Category' },
      brand: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'Brand' },
      color: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'Color' },
      hex: { type: 'hexColor', label: 'Color hex' },
      price: { required: true, type: 'integer', min: 1, label: 'Price' },
      stock_qty: { type: 'integer', min: 0, label: 'Stock quantity' },
    },
  }),
  idempotent(),
  asyncHandler(adminController.createProduct)
);
adminRoutes.post(
  '/products/:id/variants',
  requirePermission('products:write'),
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Product ID' } },
    body: {
      color: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'Color' },
      hex: { type: 'hexColor', label: 'Color hex' },
      stock_qty: { required: true, type: 'integer', min: 0, label: 'Stock quantity' },
    },
  }),
  asyncHandler(adminController.addVariant)
);
adminRoutes.put(
  '/products/:pid/variants/:pdId',
  requirePermission('products:write'),
  validateRequest({
    params: {
      pid: { required: true, type: 'integer', min: 1, label: 'Product ID' },
      pdId: { required: true, type: 'integer', min: 1, label: 'Variant ID' },
    },
    body: {
      price: { type: 'integer', min: 1, label: 'Price' },
      hex: { type: 'hexColor', label: 'Color hex' },
      stock_qty: { type: 'integer', min: 0, label: 'Stock quantity' },
    },
  }),
  asyncHandler(adminController.updateVariant)
);
adminRoutes.delete(
  '/products/:pid/variants/:pdId',
  requirePermission('products:delete'),
  validateRequest({
    params: {
      pid: { required: true, type: 'integer', min: 1, label: 'Product ID' },
      pdId: { required: true, type: 'integer', min: 1, label: 'Variant ID' },
    },
  }),
  asyncHandler(adminController.deleteVariant)
);
adminRoutes.post(
  '/products/:pid/variants/:pdId/restore',
  requirePermission('products:write'),
  validateRequest({
    params: {
      pid: { required: true, type: 'integer', min: 1, label: 'Product ID' },
      pdId: { required: true, type: 'integer', min: 1, label: 'Variant ID' },
    },
  }),
  asyncHandler(adminController.restoreVariant)
);
adminRoutes.get(
  '/customers',
  requirePermission('customers:read'),
  asyncHandler(adminController.listCustomers)
);
adminRoutes.patch(
  '/customers/:id',
  requirePermission('customers:manage'),
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Customer ID' } },
    body: {
      status: { type: 'enum', values: ['active', 'suspended'], label: 'Status' },
      role: { type: 'enum', values: ['customer', 'vip'], label: 'Role' },
    },
  }),
  asyncHandler(adminController.updateCustomerAccount)
);
adminRoutes.delete(
  '/customers/:id',
  requirePermission('customers:delete'),
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Customer ID' } },
  }),
  asyncHandler(adminController.deleteCustomer)
);
adminRoutes.post(
  '/customers/:id/restore',
  requirePermission('customers:delete'),
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Customer ID' } },
  }),
  asyncHandler(adminController.restoreCustomer)
);
adminRoutes.get(
  '/messages',
  requirePermission('messages:read'),
  asyncHandler(adminController.listMessages)
);
adminRoutes.delete(
  '/messages/:id',
  requirePermission('messages:delete'),
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Message ID' } },
  }),
  asyncHandler(adminController.deleteMessage)
);
adminRoutes.get(
  '/accounts',
  requirePermission('admins:manage'),
  asyncHandler(adminController.listAccounts)
);
adminRoutes.post(
  '/accounts',
  requirePermission('admins:manage'),
  validateRequest({
    body: {
      name: { required: true, type: 'string', minLength: 2, maxLength: 120, label: 'Name' },
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, type: 'string', minLength: 6, maxLength: 128, label: 'Password' },
      role: { type: 'enum', values: ADMIN_ROLE_VALUES, label: 'Role' },
    },
  }),
  asyncHandler(adminController.createAccount)
);
adminRoutes.patch(
  '/accounts/:id',
  requirePermission('admins:manage'),
  validateRequest({
    params: { id: { required: true, type: 'integer', min: 1, label: 'Admin ID' } },
    body: {
      role: { type: 'enum', values: ADMIN_ROLE_VALUES, label: 'Role' },
      status: { type: 'enum', values: ['active', 'suspended'], label: 'Status' },
    },
  }),
  asyncHandler(adminController.updateAccount)
);
adminRoutes.put(
  '/profile',
  validateRequest({
    body: {
      name: { type: 'string', minLength: 2, maxLength: 120, label: 'Name' },
      email: { type: 'email', label: 'Email' },
    },
  }),
  asyncHandler(adminController.updateProfile)
);
