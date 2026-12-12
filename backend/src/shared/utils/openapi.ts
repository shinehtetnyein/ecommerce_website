import {
  DELIVERY_METHOD_VALUES,
  ORDER_STATUS_VALUES,
  PAYMENT_METHOD_VALUES,
  PAYMENT_STATUS_VALUES,
} from '../constants/index.js';
import { ADMIN_ROLE_VALUES } from '../constants/permissions.js';

export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Vanguard Atelier E-Commerce API',
    version: '2.0.0',
    description:
      'Modular RESTful API v1 powered by Express + Prisma (MySQL/TiDB). Supports dual Session Cookie and HMAC-SHA256 Bearer JWT authentication, RBAC permission control, sliding-window rate limiting, Prisma transactions, soft deletes, and HTTP Idempotency-Key replay protection.',
  },
  servers: [
    { url: '/api/v1', description: 'Version 1 REST API (canonical)' },
    { url: '/api', description: 'Backward-compatible alias mapped to v1' },
  ],
  tags: [
    { name: 'System', description: 'Health check and API metadata' },
    { name: 'Auth', description: 'Authentication, token lifecycle, password reset, email verification' },
    { name: 'Users', description: 'Customer profile, password, and saved addresses' },
    { name: 'Products', description: 'Catalog browsing, filtering, pagination, and product details' },
    { name: 'Categories & Brands', description: 'Catalog categories and brands summaries' },
    { name: 'Reviews', description: 'Product reviews listing and submission' },
    { name: 'Cart & Wishlist', description: 'Guest and signed-in shopping cart and wishlist' },
    { name: 'Coupons, Shipping & Payments', description: 'Promo codes, delivery methods, and payment options' },
    { name: 'Checkout & Orders', description: 'Transactional checkout, order tracking, history, and cancellation' },
    { name: 'Inventory', description: 'Variant stock inspection and management' },
    { name: 'Contact', description: 'Support contact submission' },
    { name: 'Admin', description: 'RBAC-protected administrative operations' },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      SessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'connect.sid',
      },
    },
    parameters: {
      IdempotencyKey: {
        name: 'Idempotency-Key',
        in: 'header',
        required: false,
        schema: { type: 'string', maxLength: 128 },
      },
    },
    schemas: {
      ApiSuccessEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', enum: [true] },
          data: { type: 'object' },
          requestId: { type: 'string' },
          apiVersion: { type: 'string', example: 'v1' },
        },
        required: ['success', 'data', 'requestId', 'apiVersion'],
      },
      ApiErrorEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', enum: [false] },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'object', additionalProperties: { type: 'string' } },
            },
            required: ['code', 'message'],
          },
          requestId: { type: 'string' },
          apiVersion: { type: 'string', example: 'v1' },
        },
        required: ['success', 'error', 'requestId', 'apiVersion'],
      },
    },
  },
  paths: {
    '/health': { get: { tags: ['System'], summary: 'API and Prisma database health check', responses: { '200': { description: 'Healthy' } } } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Get currently signed-in user', responses: { '200': { description: 'User or null' } } } },
    '/auth/register': { post: { tags: ['Auth'], summary: 'Register customer account', responses: { '201': { description: 'Created' } } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Sign in with customer credentials', responses: { '200': { description: 'Authenticated' } } } },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Sign out current session', responses: { '200': { description: 'Signed out' } } } },
    '/auth/logout-all': { post: { tags: ['Auth'], summary: 'Revoke all sessions and tokens', responses: { '200': { description: 'Revoked' } } } },
    '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Request password reset token', responses: { '200': { description: 'Accepted' } } } },
    '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Complete password reset', responses: { '200': { description: 'Password reset' } } } },
    '/auth/verify-email': {
      post: { tags: ['Auth'], summary: 'Verify email token', responses: { '200': { description: 'Verified' } } },
      get: { tags: ['Auth'], summary: 'Verify email token via query', responses: { '200': { description: 'Verified' } } },
    },
    '/auth/resend-verification': { post: { tags: ['Auth'], summary: 'Resend verification link', responses: { '200': { description: 'Sent' } } } },
    '/account/profile': { put: { tags: ['Users'], summary: 'Update customer profile', responses: { '200': { description: 'Updated' } } } },
    '/account/password': { put: { tags: ['Users'], summary: 'Change customer password', responses: { '200': { description: 'Updated' } } } },
    '/account/addresses': { post: { tags: ['Users'], summary: 'Add delivery address', responses: { '201': { description: 'Created' } } } },
    '/account/addresses/{id}': { delete: { tags: ['Users'], summary: 'Delete delivery address', responses: { '200': { description: 'Deleted' } } } },
    '/products': { get: { tags: ['Products'], summary: 'List paginated catalog', responses: { '200': { description: 'Paginated catalog' } } } },
    '/products/{id}': { get: { tags: ['Products'], summary: 'Get product detail', responses: { '200': { description: 'Product detail' } } } },
    '/products/{id}/reviews': {
      get: { tags: ['Reviews'], summary: 'List product reviews', responses: { '200': { description: 'Paginated reviews' } } },
      post: { tags: ['Reviews'], summary: 'Submit product review', responses: { '201': { description: 'Review created' } } },
    },
    '/categories': { get: { tags: ['Categories & Brands'], summary: 'List active categories with counts', responses: { '200': { description: 'Categories' } } } },
    '/brands': { get: { tags: ['Categories & Brands'], summary: 'List active brands with counts', responses: { '200': { description: 'Brands' } } } },
    '/coupons': { get: { tags: ['Coupons, Shipping & Payments'], summary: 'List active promo codes', responses: { '200': { description: 'Coupons' } } } },
    '/coupons/validate': { post: { tags: ['Coupons, Shipping & Payments'], summary: 'Validate a promo code against subtotal', responses: { '200': { description: 'Validation result' } } } },
    '/shipping/options': { get: { tags: ['Coupons, Shipping & Payments'], summary: 'List shipping options and rates', responses: { '200': { description: 'Shipping options' } } } },
    '/payments/methods': { get: { tags: ['Coupons, Shipping & Payments'], summary: 'List supported payment methods', responses: { '200': { description: 'Payment methods' } } } },
    '/cart': {
      get: { tags: ['Cart & Wishlist'], summary: 'Get cart summary', responses: { '200': { description: 'Cart summary' } } },
      post: { tags: ['Cart & Wishlist'], summary: 'Add item to cart', responses: { '201': { description: 'Updated cart' } } },
    },
    '/cart/{id}': {
      patch: { tags: ['Cart & Wishlist'], summary: 'Update cart quantity', responses: { '200': { description: 'Updated cart' } } },
      delete: { tags: ['Cart & Wishlist'], summary: 'Remove cart item', responses: { '200': { description: 'Updated cart' } } },
    },
    '/wishlist': { get: { tags: ['Cart & Wishlist'], summary: 'Get wishlist', responses: { '200': { description: 'Wishlist' } } } },
    '/wishlist/toggle': { post: { tags: ['Cart & Wishlist'], summary: 'Toggle wishlist product', responses: { '200': { description: 'Updated wishlist' } } } },
    '/checkout': {
      post: {
        tags: ['Checkout & Orders'],
        summary: 'Place order via transactional checkout',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  deliveryMethod: { type: 'string', enum: [...DELIVERY_METHOD_VALUES] },
                  paymentMethod: { type: 'string', enum: [...PAYMENT_METHOD_VALUES] },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Order created' } },
      },
    },
    '/orders/checkout': { post: { tags: ['Checkout & Orders'], summary: 'Checkout alias', responses: { '201': { description: 'Order created' } } } },
    '/orders': { get: { tags: ['Checkout & Orders'], summary: 'List user orders', responses: { '200': { description: 'Paginated orders' } } } },
    '/orders/track': { get: { tags: ['Checkout & Orders'], summary: 'Track order by code & email', responses: { '200': { description: 'Order' } } } },
    '/orders/{orderId}/cancel': { post: { tags: ['Checkout & Orders'], summary: 'Cancel pending/confirmed order', responses: { '200': { description: 'Cancelled order' } } } },
    '/contact': { post: { tags: ['Contact'], summary: 'Submit support inquiry', responses: { '201': { description: 'Recorded' } } } },
    '/admin/login': { post: { tags: ['Admin'], summary: 'Admin sign in', responses: { '200': { description: 'Authenticated' } } } },
    '/admin/dashboard': { get: { tags: ['Admin'], summary: 'Admin KPI dashboard', responses: { '200': { description: 'Dashboard data' } } } },
    '/admin/orders/{orderId}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Update order/payment status',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  order_status: { type: 'string', enum: [...ORDER_STATUS_VALUES] },
                  paymentStatus: { type: 'string', enum: [...PAYMENT_STATUS_VALUES] },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Updated' } },
      },
    },
    '/admin/accounts': {
      post: {
        tags: ['Admin'],
        summary: 'Create admin account',
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { role: { type: 'string', enum: [...ADMIN_ROLE_VALUES] } },
              },
            },
          },
        },
        responses: { '201': { description: 'Created' } },
      },
    },
  },
} as const;
