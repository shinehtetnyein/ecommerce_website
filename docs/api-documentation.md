# API Documentation — Vanguard Atelier REST API v1

## Base URL & Versioning

- **Canonical prefix**: `/api/v1` (backward-compatible alias `/api` also active)
- **Interactive Swagger UI**: `/api/docs` and `/api/v1/docs`
- **OpenAPI 3.1 JSON**: `/api/v1/openapi.json`

## Response Envelopes

All endpoints return a consistent JSON envelope with `X-Request-Id` and `X-API-Version: v1` headers:

```json
{
  "success": true,
  "data": {},
  "requestId": "uuid",
  "apiVersion": "v1"
}
```

Errors return:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable summary",
    "details": { "field": "Field-specific error" }
  },
  "requestId": "uuid",
  "apiVersion": "v1"
}
```

## Authentication

- **Dual auth**: HttpOnly `connect.sid` session cookie (stored in MySQL via `PrismaSessionStore`) and/or `Authorization: Bearer <jwt>` (HS256 signed, checked against `token_version` and account `status`).
- **Admin RBAC**: Admin routes require valid admin auth plus granular permissions (`dashboard:read`, `orders:read`, `orders:update`, `products:read`, `products:write`, `products:delete`, `customers:read`, `customers:manage`, `customers:delete`, `messages:read`, `messages:delete`, `admins:manage`).

## Endpoint Summary

| Module | Endpoints | Notes |
| :--- | :--- | :--- |
| **System** | `GET /health` | Verifies Prisma database connectivity (`SELECT 1`) |
| **Auth** | `GET /auth/me`, `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `POST /auth/logout-all`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET\|POST /auth/verify-email`, `POST /auth/resend-verification` | Sliding-window rate limits + lockout after 5 failed attempts |
| **Users / Account** | `GET /account/profile`, `PUT /account/profile`, `PUT /account/password`, `POST /account/addresses`, `DELETE /account/addresses/:id` | Also mounted at `/users/*`; requires signed-in user |
| **Products** | `GET /products`, `GET /products/:id`, `GET /products/:id/reviews`, `POST /products/:id/reviews` | Supports search `q`, `category`, `brand`, price/rating filters, `inStock`, `collection`, `sort`, `page`, `limit` |
| **Categories & Brands** | `GET /categories`, `GET /brands` | Returns active categories/brands with product counts |
| **Reviews** | `GET /reviews/product/:productId`, `POST /reviews/product/:productId` | Standalone reviews routes mirroring `/products/:id/reviews` |
| **Cart** | `GET /cart`, `POST /cart`, `PATCH /cart/:id`, `DELETE /cart/:id` | Calculates promo discount, shipping, and 5% tax |
| **Wishlist** | `GET /wishlist`, `POST /wishlist/toggle` | Works for guests and signed-in users |
| **Coupons, Shipping & Payments** | `GET /coupons`, `POST /coupons/validate`, `GET /shipping/options`, `GET /payments/methods` | Modular pricing, delivery, and payment option metadata |
| **Checkout & Orders** | `POST /checkout`, `POST /orders/checkout`, `GET /orders`, `GET /orders/track`, `POST /orders/:orderId/cancel` | Checkout requires registered user; supports `Idempotency-Key` |
| **Inventory** | `GET /inventory`, `GET /inventory/stats` | Admin-protected variant stock inspection |
| **Contact** | `POST /contact` | Records support message |
| **Admin** | `/admin/me`, `/admin/login`, `/admin/logout`, `/admin/dashboard`, `/admin/orders*`, `/admin/products*`, `/admin/customers*`, `/admin/messages*`, `/admin/accounts*`, `/admin/profile` | RBAC permission guards + soft delete & restore |
