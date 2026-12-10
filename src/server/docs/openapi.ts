import { DELIVERY_METHOD_VALUES, ORDER_STATUS_VALUES, PAYMENT_METHOD_VALUES, PAYMENT_STATUS_VALUES } from '../../shared/constants.js';
import { ADMIN_ROLE_VALUES } from '../../shared/permissions.js';

export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Vanguard Atelier E-Commerce API',
    version: '1.0.0',
    description:
      'RESTful API v1 for the Vanguard Atelier e-commerce platform. Supports dual Session Cookie and HMAC-SHA256 Bearer JWT authentication, RBAC permission control, sliding-window rate limiting, MySQL transactions, soft deletes, and HTTP Idempotency-Key replay protection.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Version 1 REST API (canonical)',
    },
    {
      url: '/api',
      description: 'Backward-compatible alias mapped to v1',
    },
  ],
  tags: [
    { name: 'System', description: 'Health check and API metadata' },
    { name: 'Auth', description: 'Customer authentication, token lifecycle, password reset, email verification' },
    { name: 'Account', description: 'Authenticated customer profile, password, and addresses' },
    { name: 'Products', description: 'Catalog browsing, filtering, pagination, and product reviews' },
    { name: 'Cart & Wishlist', description: 'Guest and signed-in shopping cart and wishlist' },
    { name: 'Orders', description: 'Transactional checkout, order tracking, history, and cancellation' },
    { name: 'Contact', description: 'Support contact submission' },
    { name: 'Admin', description: 'RBAC-protected administrative operations' },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Send Authorization: Bearer <token> returned by /auth/login or /admin/login.',
      },
      SessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'connect.sid',
        description: 'HttpOnly MySQL-backed Express session cookie.',
      },
    },
    parameters: {
      IdempotencyKey: {
        name: 'Idempotency-Key',
        in: 'header',
        required: false,
        schema: { type: 'string', maxLength: 128 },
        description: 'Prevents duplicate execution of critical mutations (replays original 2xx response for identical payloads or returns 409 on payload mismatch).',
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
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: {
                type: 'object',
                additionalProperties: { type: 'string' },
              },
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
    '/health': {
      get: {
        tags: ['System'],
        summary: 'API and MySQL database health check',
        responses: {
          '200': {
            description: 'Service and database are healthy',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiSuccessEnvelope' } } },
          },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get currently signed-in customer',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: {
          '200': { description: 'Current authenticated customer or null' },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password', 'password_confirmation'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                  password_confirmation: { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Account created with session + Bearer JWT + verification preview' },
          '400': { description: 'Validation error' },
          '409': { description: 'Email already exists' },
          '429': { description: 'Rate limit exceeded' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in with customer credentials',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated user, Bearer JWT, and session cookie' },
          '401': { description: 'Invalid credentials' },
          '403': { description: 'Suspended account' },
          '423': { description: 'Account locked due to repeated failed attempts' },
          '429': { description: 'Login attempt rate limit exceeded' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Sign out current browser session',
        responses: { '200': { description: 'Signed out' } },
      },
    },
    '/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke all sessions and Bearer JWTs for the current user',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: {
          '200': { description: 'All active sessions/tokens revoked via token_version increment' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a single-use password reset token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: { email: { type: 'string', format: 'email' } },
              },
            },
          },
        },
        responses: { '200': { description: 'Reset request accepted' } },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Complete password reset with single-use token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token', 'password'],
                properties: {
                  token: { type: 'string' },
                  password: { type: 'string', minLength: 6 },
                  password_confirmation: { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Password reset and prior tokens revoked' } },
      },
    },
    '/auth/verify-email': {
      post: {
        tags: ['Auth'],
        summary: 'Verify email address using verification token',
        requestBody: {
          content: {
            'application/json': {
              schema: { type: 'object', properties: { token: { type: 'string' } } },
            },
          },
        },
        responses: { '200': { description: 'Email verified' } },
      },
      get: {
        tags: ['Auth'],
        summary: 'Verify email address via query token',
        parameters: [{ name: 'token', in: 'query', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Email verified' } },
      },
    },
    '/auth/resend-verification': {
      post: {
        tags: ['Auth'],
        summary: 'Issue a fresh email verification link for the signed-in user',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Verification link generated' } },
      },
    },
    '/account/profile': {
      put: {
        tags: ['Account'],
        summary: 'Update customer profile',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Updated profile' }, '401': { description: 'Unauthorized' } },
      },
    },
    '/account/password': {
      put: {
        tags: ['Account'],
        summary: 'Change customer password and rotate active token_version',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Password updated with rotated Bearer JWT' } },
      },
    },
    '/account/addresses': {
      post: {
        tags: ['Account'],
        summary: 'Add saved delivery address',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '201': { description: 'Address saved' } },
      },
    },
    '/account/addresses/{id}': {
      delete: {
        tags: ['Account'],
        summary: 'Delete saved delivery address',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Address deleted' } },
      },
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'Paginated catalog search, filtering, and sorting',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'brand', in: 'query', schema: { type: 'string' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'minRating', in: 'query', schema: { type: 'number' } },
          { name: 'inStock', in: 'query', schema: { type: 'boolean' } },
          { name: 'collection', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
        ],
        responses: { '200': { description: 'Paginated product catalog with facets' } },
      },
    },
    '/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Get product detail, variants, reviews, and recommendations',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Product detail' }, '404': { description: 'Not found' } },
      },
    },
    '/products/{id}/reviews': {
      get: {
        tags: ['Products'],
        summary: 'List paginated product reviews',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Paginated reviews' } },
      },
      post: {
        tags: ['Products'],
        summary: 'Submit a product review inside a DB transaction',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '201': { description: 'Review created' } },
      },
    },
    '/cart': {
      get: {
        tags: ['Cart & Wishlist'],
        summary: 'Get active cart summary with promo and delivery calculation',
        responses: { '200': { description: 'Cart summary' } },
      },
      post: {
        tags: ['Cart & Wishlist'],
        summary: 'Add product variant to cart',
        responses: { '201': { description: 'Updated cart summary' } },
      },
    },
    '/cart/{id}': {
      patch: {
        tags: ['Cart & Wishlist'],
        summary: 'Update cart line item quantity',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Updated cart summary' } },
      },
      delete: {
        tags: ['Cart & Wishlist'],
        summary: 'Remove cart line item',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Updated cart summary' } },
      },
    },
    '/wishlist': {
      get: {
        tags: ['Cart & Wishlist'],
        summary: 'Get wishlist items',
        responses: { '200': { description: 'Wishlist response' } },
      },
    },
    '/wishlist/toggle': {
      post: {
        tags: ['Cart & Wishlist'],
        summary: 'Toggle product in wishlist',
        responses: { '200': { description: 'Updated wishlist state' } },
      },
    },
    '/orders/checkout': {
      post: {
        tags: ['Orders'],
        summary: 'Transactional checkout with stock deduction and Idempotency-Key support',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ $ref: '#/components/parameters/IdempotencyKey' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'customerName',
                  'customerEmail',
                  'phone',
                  'address',
                  'city',
                  'region',
                  'paymentMethod',
                ],
                properties: {
                  customerName: { type: 'string' },
                  customerEmail: { type: 'string', format: 'email' },
                  phone: { type: 'string' },
                  address: { type: 'string' },
                  city: { type: 'string' },
                  region: { type: 'string' },
                  postalCode: { type: 'string' },
                  deliveryMethod: { type: 'string', enum: [...DELIVERY_METHOD_VALUES] },
                  paymentMethod: { type: 'string', enum: [...PAYMENT_METHOD_VALUES] },
                  promoCode: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Order created' },
          '401': { description: 'Sign in required' },
          '409': { description: 'Stock conflict or Idempotency-Key payload mismatch' },
        },
      },
    },
    '/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List orders for current owner/user with search, status filter, sort, and pagination',
        responses: { '200': { description: 'Paginated orders' } },
      },
    },
    '/orders/track': {
      get: {
        tags: ['Orders'],
        summary: 'Public order lookup by orderId and email',
        parameters: [
          { name: 'orderId', in: 'query', required: true, schema: { type: 'string' } },
          { name: 'email', in: 'query', required: true, schema: { type: 'string', format: 'email' } },
        ],
        responses: { '200': { description: 'Matched order' }, '404': { description: 'Order not found' } },
      },
    },
    '/orders/{orderId}/cancel': {
      post: {
        tags: ['Orders'],
        summary: 'Cancel pending order and restore inventory transactionally',
        parameters: [
          { name: 'orderId', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/IdempotencyKey' },
        ],
        responses: { '200': { description: 'Order cancelled' } },
      },
    },
    '/contact': {
      post: {
        tags: ['Contact'],
        summary: 'Submit customer support message',
        responses: { '201': { description: 'Support message recorded' } },
      },
    },
    '/admin/login': {
      post: {
        tags: ['Admin'],
        summary: 'Authenticate admin operator (returns Bearer JWT + session + RBAC permissions)',
        responses: {
          '200': { description: 'Admin authenticated' },
          '401': { description: 'Invalid credentials' },
          '423': { description: 'Admin account locked' },
          '429': { description: 'Rate limit exceeded' },
        },
      },
    },
    '/admin/me': {
      get: {
        tags: ['Admin'],
        summary: 'Get authenticated admin profile and RBAC permissions',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Current admin or null' } },
      },
    },
    '/admin/dashboard': {
      get: {
        tags: ['Admin'],
        summary: 'Admin KPI dashboard (Permission: dashboard:read)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'KPIs and recent orders' }, '403': { description: 'Forbidden' } },
      },
    },
    '/admin/orders': {
      get: {
        tags: ['Admin'],
        summary: 'List all orders (Permission: orders:read)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Paginated orders' } },
      },
    },
    '/admin/orders/{orderId}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Update order/payment status (Permission: orders:update)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'orderId', in: 'path', required: true, schema: { type: 'string' } }],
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
        responses: { '200': { description: 'Updated order' }, '403': { description: 'Forbidden' } },
      },
    },
    '/admin/products': {
      get: {
        tags: ['Admin'],
        summary: 'List inventory variants including optional archived filter (Permission: products:read)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Paginated inventory' } },
      },
      post: {
        tags: ['Admin'],
        summary: 'Create product + initial variant (Permission: products:write, Idempotent)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ $ref: '#/components/parameters/IdempotencyKey' }],
        responses: { '201': { description: 'Created product and variant' } },
      },
    },
    '/admin/products/{pid}/variants/{pdId}': {
      put: {
        tags: ['Admin'],
        summary: 'Update product & variant (Permission: products:write)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [
          { name: 'pid', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'pdId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: { '200': { description: 'Updated variant' } },
      },
      delete: {
        tags: ['Admin'],
        summary: 'Soft-delete variant (Permission: products:delete)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [
          { name: 'pid', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'pdId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: { '200': { description: 'Variant soft-deleted' } },
      },
    },
    '/admin/products/{pid}/variants/{pdId}/restore': {
      post: {
        tags: ['Admin'],
        summary: 'Restore a soft-deleted variant (Permission: products:write)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [
          { name: 'pid', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'pdId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: { '200': { description: 'Variant restored' } },
      },
    },
    '/admin/customers': {
      get: {
        tags: ['Admin'],
        summary: 'List customers with status/archived filter (Permission: customers:read)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Paginated customers' } },
      },
    },
    '/admin/customers/{id}': {
      patch: {
        tags: ['Admin'],
        summary: 'Update customer status (active/suspended) or role (Permission: customers:manage)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Customer updated' } },
      },
      delete: {
        tags: ['Admin'],
        summary: 'Soft-delete customer account (Permission: customers:delete)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Customer archived' } },
      },
    },
    '/admin/customers/{id}/restore': {
      post: {
        tags: ['Admin'],
        summary: 'Restore soft-deleted customer (Permission: customers:delete)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Customer restored' } },
      },
    },
    '/admin/accounts': {
      get: {
        tags: ['Admin'],
        summary: 'List admin team accounts & RBAC roles (Permission: admins:manage)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Admin list' }, '403': { description: 'Forbidden' } },
      },
      post: {
        tags: ['Admin'],
        summary: 'Create admin account with RBAC role (Permission: admins:manage)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                  role: { type: 'string', enum: [...ADMIN_ROLE_VALUES] },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Admin created' }, '403': { description: 'Forbidden' } },
      },
    },
    '/admin/accounts/{id}': {
      patch: {
        tags: ['Admin'],
        summary: 'Update admin role or active/suspended status (Permission: admins:manage)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Admin updated' } },
      },
    },
    '/admin/messages': {
      get: {
        tags: ['Admin'],
        summary: 'List support messages (Permission: messages:read)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        responses: { '200': { description: 'Paginated messages' } },
      },
    },
    '/admin/messages/{id}': {
      delete: {
        tags: ['Admin'],
        summary: 'Soft-delete support message (Permission: messages:delete)',
        security: [{ BearerAuth: [] }, { SessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Message archived' } },
      },
    },
  },
} as const;
