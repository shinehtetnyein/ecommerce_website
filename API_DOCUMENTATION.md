# API Documentation — Vanguard Atelier REST API v1

> **Interactive Docs:** When the server is running, OpenAPI 3.1 JSON is served at `/api/v1/openapi.json` (and `/api/openapi.json`) and Swagger UI is mounted at `/api/docs` and `/api/v1/docs`.
> **Spec Synchronization Note:** Compared against the actual Express routers (`src/server/routes/*.ts`), [`src/server/docs/openapi.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/docs/openapi.ts) omits `POST /admin/logout`, `POST /admin/products/:id/variants`, and `PUT /admin/profile`. **This document reflects every active route defined in the source code.**

---

## 1. Global Conventions

### 1.1 Base URLs & Headers
- **Canonical Base URL:** `/api/v1` (e.g., `http://localhost:3000/api/v1`)
- **Compatibility Alias:** `/api` maps identically to `/api/v1` (and the frontend `apiRequest` helper normalizes `/api/*` calls to `/api/v1/*`).
- **Response Headers:** Every API response sets:
  - `X-Request-Id`: Echoed incoming `X-Request-Id` (up to 128 chars) or generated UUIDv4
  - `X-API-Version`: `v1`
  - `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (and `Retry-After` on `429`), except `/health`, `/docs*`, and `/openapi.json`
- **Authentication Mechanisms (Dual Auth):**
  1. `Authorization: Bearer <jwt>` (takes priority if present; customer token stored under `va_user_token`, admin token under `va_admin_token` on the client)
  2. `Cookie: connect.sid=<signed_session_id>` (`HttpOnly`, `SameSite=Lax`, persisted in MySQL `sessions`)
- **Idempotency Header:** Send `Idempotency-Key: <unique-string-max-128>` (or `body.idempotencyKey`) on supported mutation endpoints (`/orders/checkout`, `/orders/:orderId/cancel`, `/admin/products`). Successful `2xx` responses are cached for **24 hours** and replayed with header `X-Idempotency-Replayed: true`. Reusing the same key with a different request payload returns `409 IDEMPOTENCY_CONFLICT`.

### 1.2 Standard Response Envelopes

**Success Envelope (`ApiSuccessEnvelope<T>`):**
```json
{
  "success": true,
  "data": {},
  "requestId": "6f8a0f9d-4c8d-41a2-9c2d-9f4c2f92c110",
  "apiVersion": "v1"
}
```

**Error Envelope (`ApiErrorEnvelope`):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email must be a valid email address.",
    "details": {
      "email": "Email must be a valid email address."
    }
  },
  "requestId": "6f8a0f9d-4c8d-41a2-9c2d-9f4c2f92c110",
  "apiVersion": "v1"
}
```

**Global Rate Limit:** `300 requests / 60s` per IP across `/api/v1/*` (returns `429 RATE_LIMIT_EXCEEDED`).

---

## 2. System & OpenAPI Endpoints

### `GET /api/v1/health`
- **Description:** Checks API process availability and executes `SELECT 1 AS ok` against MySQL.
- **Auth:** Public (skipped by rate limiter).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "database": "connected",
    "apiVersion": "v1",
    "timestamp": "2026-12-09T07:00:00.000Z"
  },
  "requestId": "...",
  "apiVersion": "v1"
}
```

### `GET /api/v1/openapi.json` & `GET /api/openapi.json`
- **Description:** Returns raw OpenAPI `3.1.0` specification JSON (not wrapped in `ApiSuccessEnvelope`).

### `GET /api/docs` & `GET /api/v1/docs`
- **Description:** Serves interactive Swagger UI HTML documentation.

---

## 3. Authentication Module (`/api/v1/auth`)

### `GET /api/v1/auth/me`
- **Description:** Returns the currently authenticated active customer profile (with addresses) or `null`.
- **Auth:** Optional (`Bearer` JWT or session cookie). Suspended accounts have session cleared and return `user: null`.
- **Response (`200 OK`):** `{ "success": true, "data": { "user": { "id": 1, "name": "Alex Morgan", "email": "alex@example.com", "phone": "...", "role": "customer", "status": "active", "emailVerified": true, "addresses": [...] } } }`

### `POST /api/v1/auth/login`
- **Description:** Authenticates a customer, merges any existing `guest:<guestId>` cart and wishlist into `user:<id>`, resets failed login counters, sets `req.session.user`, and returns a Bearer JWT.
- **Auth:** Public. **Rate Limit:** `authAttemptRateLimiter` (10 req / 15m per IP+email).
- **Validation Rules:** `body.email` required valid email; `body.password` required minLength 1.
- **Request Body:**
```json
{
  "email": "alex@example.com",
  "password": "your_password"
}
```
- **Response (`200 OK`):** `{ "success": true, "data": { "user": {...}, "token": "<jwt>", "tokenType": "Bearer", "expiresIn": 604800 } }`
- **Possible Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` (warns when <= 2 attempts remain before lockout), `403 ACCOUNT_SUSPENDED`, `423 ACCOUNT_LOCKED` (after 5 wrong passwords -> 5 min lockout), `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/register`
- **Description:** Creates a new unverified `'customer'` account, merges guest cart/wishlist, issues a 24h email verification token, creates session & JWT.
- **Auth:** Public. **Rate Limit:** `authAttemptRateLimiter` (10 / 15m).
- **Validation Rules:** `name` required string (2–120), `email` required email, `password` required string (6–128), `password_confirmation` required matching `password`.
- **Request Body:**
```json
{
  "name": "Jordan Lee",
  "email": "jordan@example.com",
  "password": "securePassword123",
  "password_confirmation": "securePassword123"
}
```
- **Response (`201 Created`):** Returns `{ user, token, tokenType: "Bearer", expiresIn }`, plus `verificationPreviewUrl` and `devVerificationToken` when `NODE_ENV !== 'production'`.
- **Possible Errors:** `400 VALIDATION_ERROR`, `409 EMAIL_EXISTS`, `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/logout`
- **Description:** Clears `req.session.user` from Express session store (client also clears `va_user_token`).
- **Auth:** Public / Session.
- **Response (`200 OK`):** `{ "ok": true }`

### `POST /api/v1/auth/logout-all`
- **Description:** Increments `users.token_version` in MySQL and deletes `req.session.user`, revoking all active Bearer JWTs and sessions across all devices.
- **Auth:** Required (`requireUserApi`).
- **Response (`200 OK`):** `{ "ok": true, "message": "Signed out from all active sessions and tokens." }`
- **Errors:** `401 UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_REVOKED`, `403 ACCOUNT_SUSPENDED`.

### `POST /api/v1/auth/forgot-password`
- **Description:** Generates a single-use 30-minute SHA-256 hashed password reset token if an active non-suspended user matches the email. Always returns generic acceptance message to mitigate enumeration (in dev mode returns `previewUrl`, `devToken`, `expiresAt`).
- **Auth:** Public. **Rate Limit:** `sensitiveActionRateLimiter` (8 req / 15m).
- **Validation Rules:** `body.email` required valid email.
- **Request Body:** `{ "email": "alex@example.com" }`
- **Response (`200 OK`):** `{ "message": "If an active account matches this email address, password reset instructions have been generated.", "previewUrl": "/reset-password?token=...", "devToken": "...", "expiresAt": "..." }`

### `POST /api/v1/auth/reset-password`
- **Description:** Consumes single-use `password_reset` token atomically, updates `password_hash`, clears lockouts, and bumps `token_version`.
- **Auth:** Public. **Rate Limit:** `sensitiveActionRateLimiter` (8 / 15m).
- **Validation Rules:** `token` required minLength 16; `password` required 6–128 chars. Service additionally checks `password === (password_confirmation ?? passwordConfirmation ?? '')`.
- **Request Body:**
```json
{
  "token": "<raw-reset-token>",
  "password": "newPassword123",
  "password_confirmation": "newPassword123"
}
```
- **Response (`200 OK`):** `{ "message": "Your password has been reset. You can now sign in with your new password." }`
- **Errors:** `400 VALIDATION_ERROR` / `INVALID_RESET_TOKEN`, `404 NOT_FOUND`, `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/verify-email` & `GET /api/v1/auth/verify-email`
- **Description:** Consumes single-use `email_verification` token (`body.token` for `POST` or `query.token` for `GET`) and sets `users.email_verified_at`.
- **Auth:** Public. **Rate Limit:** `sensitiveActionRateLimiter` (8 / 15m).
- **Response (`200 OK`):** `{ "user": {...}, "message": "Your email address has been verified." }`
- **Errors:** `400 VALIDATION_ERROR` / `INVALID_VERIFICATION_TOKEN`, `404 NOT_FOUND`, `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/resend-verification`
- **Description:** Issues a fresh 24-hour email verification token if the signed-in user is not yet verified.
- **Auth:** Required (`requireUserApi`). **Rate Limit:** `sensitiveActionRateLimiter` (8 / 15m).
- **Response (`200 OK`):** `{ "alreadyVerified": false, "message": "A new email verification link has been generated.", "previewUrl": "...", "devToken": "...", "expiresAt": "..." }`

---

## 4. Customer Account Module (`/api/v1/account`)

> **Authentication:** All routes under `/api/v1/account` require `requireUserApi`.

### `PUT /api/v1/account/profile`
- **Description:** Updates authenticated customer `name`, `email`, and optional `phone`.
- **Validation Rules:** `name` required (2–120), `email` required email, `phone` optional (max 40).
- **Request Body:** `{ "name": "Alex Morgan", "email": "alex@example.com", "phone": "+1 (415) 555-0142" }`
- **Response (`200 OK`):** `{ "user": {...} }`
- **Errors:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `404 NOT_FOUND`, `409` (`Email is already in use.`).

### `PUT /api/v1/account/password`
- **Description:** Verifies `currentPassword`, hashes `newPassword` (must differ from current), increments `token_version` (invalidating older devices), updates `req.session.user.tokenVersion`, and returns a rotated Bearer JWT.
- **Validation Rules:** `currentPassword` required minLength 1; `newPassword` required 6–128 chars.
- **Request Body:** `{ "currentPassword": "oldPassword", "newPassword": "newPassword123" }`
- **Response (`200 OK`):** `{ "ok": true, "user": {...}, "token": "<new-jwt>", "tokenType": "Bearer", "expiresIn": 604800 }`
- **Errors:** `400` (`Current password is incorrect.` / password mismatch rules / `VALIDATION_ERROR`), `401 UNAUTHORIZED`.

### `POST /api/v1/account/addresses`
- **Description:** Creates a saved shipping address for the authenticated user (first address or `isDefault: true` clears previous defaults in a transaction).
- **Validation Rules:** `label` (1–60), `recipient` (2–120), `phone` (4–40), `address` (3–255), `city` (1–100), `region` (1–100) all required; optional `postalCode`, `isDefault` (boolean).
- **Request Body:**
```json
{
  "label": "Studio",
  "recipient": "Alex Morgan",
  "phone": "+1 (415) 555-0142",
  "address": "742 Evergreen Terrace, Suite 4B",
  "city": "San Francisco",
  "region": "California",
  "postalCode": "94107",
  "isDefault": true
}
```
- **Response (`201 Created`):** `{ "addresses": [...] }`

### `DELETE /api/v1/account/addresses/:id`
- **Description:** Deletes a saved address scoped to `user_id = req.authUser.id`.
- **Params:** `id` required integer (`min: 1`).
- **Response (`200 OK`):** `{ "addresses": [...] }`

---

## 5. Products & Reviews Module (`/api/v1/products`)

### `GET /api/v1/products`
- **Description:** Returns paginated active products (`deleted_at IS NULL`) with hydrated non-deleted variants, gallery URLs, and store facets (`categories`, `brands`, `minPrice`, `maxPrice`).
- **Auth:** Public.
- **Query Parameters:**
  - `q`: Case-insensitive `LIKE` search across `name`, `category`, `brand`, `description`, `spec_processor`
  - `category`: Exact category filter (`'All'` ignored)
  - `brand`: Exact brand filter (`'All'` ignored)
  - `minPrice`, `maxPrice`: Numeric bounds
  - `minRating`: Minimum average star rating
  - `inStock`: `'true'` filters products having >= 1 active variant with `stock_qty > 0`
  - `collection`: `'bestseller' | 'new' | 'trending' | 'recommended'`
  - `sort`: `'featured'` (default) | `'price_asc'` | `'price_desc'` | `'rating_desc'` | `'discount_desc'` | `'newest'` | `'bestselling'`
  - `page` (default `1`), `limit` (default `12`, clamped `1–48`)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "items": [{ "id": 1, "name": "Alienware X14 R2", "price": 1899, "variants": [...], "gallery": [...] }],
    "currentPage": 1,
    "totalPages": 2,
    "totalItems": 8,
    "perPage": 6,
    "facets": {
      "categories": ["Gaming", "Ultrabooks", "Business", "Everyday"],
      "brands": ["Alienware", "XPS", "Latitude", "Inspiron"],
      "minPrice": 799,
      "maxPrice": 2599
    }
  }
}
```

### `GET /api/v1/products/:id`
- **Description:** Fetches full product details, all product reviews, up to 3 `related` products (same category), and up to 4 `recommended` products.
- **Params:** `id` required integer (`min: 1`).
- **Response (`200 OK`):** `{ "product": {...}, "reviews": [...], "related": [...], "recommended": [...] }`
- **Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

### `GET /api/v1/products/:id/reviews`
- **Description:** Returns paginated reviews for product `:id`.
- **Params & Query:** `id` required int; `rating` (`1–5` or `'all'`), `sort` (`'newest'` | `'highest'` | `'lowest'`), `page` (default `1`), `limit` (default `5`, max `24`).
- **Response (`200 OK`):** `{ "reviews": [...], "pagination": { "currentPage": 1, "totalPages": 1, "totalItems": 1, "perPage": 5, "hasMore": false } }`

### `POST /api/v1/products/:id/reviews`
- **Description:** Inserts a review inside a MySQL transaction and recomputes `products.rating` (rounded to 1 decimal) and `products.review_count`.
- **Auth:** Optional (`verified` is `true` if user signed in, `false` otherwise).
- **Validation Rules:** `params.id` int >= 1; `body.rating` number `1–5`; `body.title` string `2–200`; `body.comment` string `3–2000`; `author` resolved from `body.author` or `actor.name` (required non-empty).
- **Request Body:** `{ "author": "Sam Rivera", "rating": 5, "title": "Crisp OLED", "comment": "Silent thermals under heavy IDE workloads." }`
- **Response (`201 Created`):** `{ "review": {...}, "rating": 4.9, "reviewCount": 2 }`

---

## 6. Shopping Cart & Wishlist Module (`/api/v1/cart`, `/api/v1/wishlist`)

> **Owner Scope:** Resolved automatically via `getOwnerContext(req)` as `user:<id>` when authenticated or `guest:<session.guestId>` when anonymous.

### `GET /api/v1/cart`
- **Description:** Returns current owner's cart summary with promo evaluation, delivery cost, and 5% tax.
- **Query Params:** `deliveryMethod` (`'standard' | 'express' | 'pickup'`, default `'standard'`), `promoCode` (optional).
- **Response (`200 OK`):** `{ "items": [...], "itemCount": 1, "subtotal": 1599, "originalSubtotal": 1799, "productSavings": 200, "discountAmount": 160, "appliedPromo": { "code": "STUDIO10", "label": "..." }, "promoError": null, "deliveryMethod": "standard", "shippingCost": 0, "freeShippingThreshold": 1000, "taxAmount": 72, "totalAmount": 1511 }`

### `POST /api/v1/cart`
- **Description:** Adds quantity of a product (specific finish `color` or first in-stock variant) to bag, enforcing `nextQty <= variant.stock_qty`.
- **Validation Rules:** `productId` required int `>= 1`; `qty` optional int `1–50` (default `1`); optional `color`.
- **Response (`201 Created`):** Full `CartSummary`.
- **Errors:** `400`, `404` (`Product not found.`), `409` (`Out of stock` or stock limit exceeded).

### `PATCH /api/v1/cart/:id`
- **Description:** Updates line item quantity, preserving supplied `deliveryMethod` & `promoCode` in summary calculation.
- **Validation:** `params.id` required int `>= 1`; `body.qty` required int `1–50`; optional `deliveryMethod`, `promoCode`.
- **Response (`200 OK`):** Updated `CartSummary`.
- **Errors:** `400`, `404` (`Cart item not found.`), `409` (insufficient variant stock).

### `DELETE /api/v1/cart/:id`
- **Description:** Deletes a cart item owned by current user/guest.
- **Params:** `id` required int `>= 1`.
- **Response (`200 OK`):** Updated `CartSummary`.

### `GET /api/v1/wishlist`
- **Description:** Returns `{ productIds, products }` for current owner (excluding soft-deleted products).
- **Response (`200 OK`):** `{ "productIds": [1, 2], "products": [...] }`

### `POST /api/v1/wishlist/toggle`
- **Description:** Toggles a product in/out of the current owner's wishlist.
- **Validation:** `body.productId` required int `>= 1`.
- **Response (`200 OK`):** `{ "wishlisted": true, "productIds": [1, 2], "products": [...] }`

---

## 7. Orders & Checkout Module (`/api/v1/orders`)

### `POST /api/v1/orders/checkout`
- **Description:** Places an order inside a MySQL transaction: checks optional `idempotencyKey`, prices cart server-side, verifies variant stock, atomically decrements `product_variants.stock_qty` (`stock_qty >= qty`), increments `products.sales_count`, inserts `orders` + `order_items`, assigns `ORD-<1000+id>`, and clears cart.
- **Auth:** **Required (`requireUserApi`)** — guests receive `401 UNAUTHORIZED`.
- **Headers:** Optional `Idempotency-Key` (max 128 chars).
- **Validation Rules:** `customerName` (2–200), `customerEmail` (email), `phone` (4–50), `address` (3–255), `city` (1–100), `region` (1–100), `paymentMethod` (`'Cash On Delivery' | 'Bank Transfer' | 'Card Verification'`), optional `deliveryMethod` (`'standard' | 'express' | 'pickup'`), `postalCode`, `promoCode`.
- **Request Body:**
```json
{
  "customerName": "Alex Morgan",
  "customerEmail": "alex@example.com",
  "phone": "+1 (415) 555-0142",
  "address": "742 Evergreen Terrace, Suite 4B",
  "city": "San Francisco",
  "region": "California",
  "postalCode": "94107",
  "deliveryMethod": "standard",
  "paymentMethod": "Bank Transfer",
  "promoCode": "STUDIO10",
  "idempotencyKey": "chk_1700000000_ab12cd"
}
```
- **Response (`201 Created`):** `{ "order": { "id": 4, "order_id": "ORD-1004", "order_status": "pending", "paymentStatus": "awaiting_transfer", ... } }`
- **Errors:** `400` (empty cart / validation), `401 UNAUTHORIZED`, `409` (`Insufficient stock` or `IDEMPOTENCY_CONFLICT`).

### `GET /api/v1/orders`
- **Description:** Lists orders scoped to current user (`user_id = ? OR owner_key = ?`) or guest session (`owner_key = ?`).
- **Query Params:** `q` (matches `order_code`, `customer_name`, `customer_email`, or item `product_name`), `status` (`all` or `OrderStatus`), `sort` (`newest` | `oldest` | `total_desc` | `total_asc`), `page` (default `1`), `limit` (default `10`, max `50`).
- **Response (`200 OK`):** `{ "orders": [...], "pagination": {...} }`

### `GET /api/v1/orders/track`
- **Description:** Public order lookup verifying both order reference code and customer email (case-insensitive).
- **Validation Query Params:** `orderId` required string (`minLength: 4`), `email` required email.
- **Response (`200 OK`):** `{ "order": {...} }` | **Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

### `POST /api/v1/orders/:orderId/cancel`
- **Description:** Cancels a `pending` or `confirmed` order owned by current `ownerKey` or `userId`, restoring variant stock inside a DB transaction. Supports `Idempotency-Key`.
- **Auth:** Owner-scoped (`getOwnerContext`).
- **Response (`200 OK`):** `{ "order": { ..., "order_status": "cancelled" } }`
- **Errors:** `400` (`Only pending or confirmed orders can be cancelled.`), `404` (`Order not found.`), `409 IDEMPOTENCY_CONFLICT`.

---

## 8. Contact Support Module (`/api/v1/contact`)

### `POST /api/v1/contact`
- **Description:** Submits a customer support inquiry into `support_messages`. Falls back to authenticated `actor.name` / `actor.email` if omitted in body.
- **Validation:** `body.msg` required string (`5–4000` chars); service also validates non-empty `name`, valid `email`, and non-empty `msg`.
- **Request Body:** `{ "name": "Alex", "email": "alex@example.com", "subject": "Fleet Quote", "msg": "Looking for 15 Latitude units." }`
- **Response (`201 Created`):** `{ "ok": true, "message": "Message sent successfully." }`

---

## 9. Admin Operations Console Module (`/api/v1/admin`)

> **Authentication & RBAC:** `/admin/me`, `/admin/login`, and `/admin/logout` are unguarded; all other `/admin/*` endpoints require `requireAdminApi` plus the indicated `Permission`.

### Session & Operator Auth
- **`GET /api/v1/admin/me`**: Returns `{ "admin": AdminUser | null }`.
- **`POST /api/v1/admin/login`** (`authAttemptRateLimiter` 10 / 15m): Validates `email` & `password`, checks suspension/lockout (5 attempts -> 5 min `423 ACCOUNT_LOCKED`), sets `req.session.admin`, returns `{ admin, token, tokenType: "Bearer", expiresIn }`.
- **`POST /api/v1/admin/logout`**: Deletes `req.session.admin` and returns `{ "ok": true }`.
- **`PUT /api/v1/admin/profile`** (`requireAdminApi`): Updates signed-in admin's own `name` (2–120), `email`, and optional `password` (min 6 chars if provided; bumps `token_version`), returning rotated JWT + refreshed `admin`. *(Documented in `adminRoutes.ts`; absent from `openapi.ts`.)*

### Dashboard & Orders
- **`GET /api/v1/admin/dashboard`** (`dashboard:read`): Returns `{ kpis: { users, pendingOrders, totalOrders, totalRevenue, messages, totalStock, productsCount }, daySeries: [...7 days], recentOrders: [...up to 6] }`.
- **`GET /api/v1/admin/orders`** (`orders:read`): Query: `status`, `paymentStatus`, `q`, `sort`, `page`, `limit` (`max 50`). Returns `{ orders, pagination }`.
- **`PATCH /api/v1/admin/orders/:orderId/status`** (`orders:update`): Body `{ order_status?: OrderStatus, paymentStatus?: PaymentStatus }`. Returns `{ order }`. *(Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404`.)*

### Inventory & Products
- **`GET /api/v1/admin/products`** (`products:read`): Query: `q`, `category`, `brand`, `stockStatus` (`all | in_stock | low | out | archived`), `sort` (`id_asc | stock_asc | stock_desc | price_asc | price_desc | name_asc`), `page`, `limit`. Returns `{ variants, products, pagination, facets }`.
- **`POST /api/v1/admin/products`** (`products:write`, `uploadProductImage.single('img_name')`, `idempotent()`): Multipart `FormData` or JSON creating a product, primary gallery image, and initial color variant atomically. Required: `name` (2–255), `category` (2–100), `brand` (1–100), `color` (1–100), `price` (int >= 1); optional `hex` (`hexColor`), `stock_qty` (int >= 0), `originalPrice`, `description`, `processor`, `memory`, `storage`, `display`, `graphics`, `weight`, file `img_name` (max 5 MB `image/*`). Returns `201 Created` with `{ product, variant }`.
- **`POST /api/v1/admin/products/:id/variants`** (`products:write`): Params: `id` int >= 1. Body: `color` (1–100 required), `hex` (`hexColor`), `stock_qty` (int >= 0 required). Reactivates soft-deleted same-color variant or inserts new one. Returns `201 { variant }` (or `409` if active variant color exists). *(Present in `adminRoutes.ts`; omitted from `openapi.ts`.)*
- **`PUT /api/v1/admin/products/:pid/variants/:pdId`** (`products:write`): Updates parent product (`name`, `category`, `brand`, `price`) and/or variant (`color`, `hex`, `stock_qty`) transactionally. Returns `200 { product, variant }`.
- **`DELETE /api/v1/admin/products/:pid/variants/:pdId`** (`products:delete`): Soft-deletes variant (`deleted_at = NOW()`). Returns `200 { ok: true }`.
- **`POST /api/v1/admin/products/:pid/variants/:pdId/restore`** (`products:write`): Restores archived variant (`deleted_at = NULL`). Returns `200 { ok: true }`.

### Customers, Messages & Team RBAC
- **`GET /api/v1/admin/customers`** (`customers:read`): Query: `q`, `status` (`all | active | suspended | archived`), `sort` (`id_asc | newest | orders_desc | spent_desc`), `page`, `limit`. Returns `{ customers, pagination }`.
- **`PATCH /api/v1/admin/customers/:id`** (`customers:manage`): Body `{ status?: 'active' | 'suspended', role?: 'customer' | 'vip' }` (suspending increments `token_version`). Returns `{ ok: true }`.
- **`DELETE /api/v1/admin/customers/:id`** (`customers:delete`): Soft-deletes customer (`deleted_at = NOW()`, bumps `token_version`). Returns `{ ok: true }`.
- **`POST /api/v1/admin/customers/:id/restore`** (`customers:delete`): Clears `deleted_at` on archived customer. Returns `{ ok: true }`.
- **`GET /api/v1/admin/messages`** (`messages:read`): Query: `q`, `sort` (`newest | oldest`), `page`, `limit`. Returns `{ messages, pagination }`.
- **`DELETE /api/v1/admin/messages/:id`** (`messages:delete`): Soft-deletes support inquiry (`deleted_at = NOW()`). Returns `{ ok: true }`.
- **`GET /api/v1/admin/accounts`** (`admins:manage`): Lists active (non-deleted) team admins `{ admins }`.
- **`POST /api/v1/admin/accounts`** (`admins:manage`): Body `{ name (2–120), email, password (6–128), role? ('super_admin' | 'manager' | 'inventory_clerk' | 'support') }`. Returns `201 { admin }` or `409` duplicate email.
- **`PATCH /api/v1/admin/accounts/:id`** (`admins:manage`): Body `{ role?, status? }`. Blocks suspending or changing role of self (`targetId === req.authAdmin.id`). Bumps `token_version` when suspending or changing role. Returns `200 { admin }`.
