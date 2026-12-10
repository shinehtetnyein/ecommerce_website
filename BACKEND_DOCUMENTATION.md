# Back-End Documentation — Vanguard Atelier

## 1. Back-End Technology Stack & Frameworks

| Component | Technology / Package | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js (ESM, `"type": "module"`) | Node `20.12+` / `24.x` (`process.loadEnvFile`) | Executes TypeScript server and DB CLI utilities |
| **Web Framework** | Express | `^5.3.0` | HTTP routing, JSON/urlencoded parsing, static file serving, error middleware |
| **Database Driver** | `mysql2` (`mysql2/promise`) | `^3.26.1` | Async MySQL pool (`connectionLimit: 10`, UTC `'Z'`, `decimalNumbers: true`) |
| **Session Store** | `express-session` + `MySQLSessionStore` | `^1.19.0` | Server session persistence stored in MySQL `sessions` table |
| **Cryptography** | `bcryptjs` & Node `node:crypto` | `^3.0.3` / built-in | Bcrypt password hashing (cost 10), HS256 JWT signing (`timingSafeEqual`), SHA-256 auth/idempotency hashes |
| **Multipart Uploads** | `multer` | `^2.5.0` | Product image uploads (`diskStorage` to `public/images/img/dell`, max 5 MB) |
| **API Docs** | `swagger-ui-express` | `^5.0.1` | Serves OpenAPI `3.1.0` interactive documentation UI |
| **TS Runner** | `tsx` | `^4.23.15` | Development watch (`tsx watch server.ts`), production start (`tsx server.ts`), DB CLIs |

---

## 2. Back-End Folder & File Structure

```text
├── server.ts                                 # Process bootstrap: seedDatabase(), Express + Vite/dist SPA, graceful shutdown
└── src/
    ├── shared/                               # Contracts shared with client
    │   ├── constants.ts                      # Order/payment/delivery enums, shipping & tax constants, default promos
    │   ├── permissions.ts                    # User/Admin role types & ROLE_PERMISSIONS map (12 permissions)
    │   └── types.ts                          # Domain interfaces, API payloads & response envelopes
    └── server/
        ├── app.ts                            # `createApp()` Express factory
        ├── config/
        │   ├── env.ts                        # Env loader, PORT, secret fallbacks, DB_CONFIG, directory paths
        │   └── upload.ts                     # `uploadProductImage` Multer middleware
        ├── controllers/                      # HTTP request adaptation & session updates (8 files)
        ├── db/                               # Pool, transactions, schema, migrations, seed, backup & inspect CLIs (7 files)
        ├── docs/
        │   └── openapi.ts                    # `openApiSpec` OpenAPI 3.1.0 document
        ├── middleware/                       # Auth, validation, rate limiting, idempotency, error handler (5 files)
        ├── repositories/                     # Parameterized SQL data-access objects (9 files)
        ├── routes/                           # Express Router definitions + inline validation schemas (9 files)
        ├── services/                         # Business rules & transactional domain workflows (8 files)
        └── utils/                            # Request ID/envelopes, JWT HMAC, pagination/image helpers (4 files)
```

---

## 3. Back-End Architecture & Design Patterns

### 3.1 Layered Request Pipeline
Requests pass through clearly separated architectural layers:

1. **Global App Middleware (`src/server/app.ts`):**
   - `app.set('trust proxy', 1)`
   - `express.static(PUBLIC_DIR)` serves `public/` directly (including `/images/img/dell/*`)
   - `requestContextMiddleware` assigns/propagates `X-Request-Id` and sets `X-API-Version: v1`
   - `express.urlencoded({ extended: true })` and `express.json()`
   - `session({ secret: SESSION_SECRET, store: new MySQLSessionStore(), resave: false, saveUninitialized: true, cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7d } })`
2. **Router Prefix & Versioning (`src/server/app.ts` & `src/server/routes/index.ts`):**
   - Mounted at both `/api/v1` (canonical) and `/api` (backward-compatible alias).
   - `apiRouter` applies `globalApiRateLimiter` -> `attachOptionalAuth`, then delegates to `/health` and 8 domain routers.
3. **Route-Level Guards & Validation:**
   - Auth/RBAC middleware (`requireUserApi`, `requireAdminApi`, `requirePermission`), multipart parser (`uploadProductImage.single`), schema validation (`validateRequest`), and replay safety (`idempotent()`).
4. **Controllers (`src/server/controllers/*`):**
   - Wrapped in `asyncHandler` so promise rejections forward directly to `errorMiddleware`.
   - Extract validated inputs, invoke services, update `req.session.user` / `req.session.admin` when authentication changes, and respond via `sendSuccess(res, data, statusCode)`.
5. **Services (`src/server/services/*`):**
   - Own domain validation rules, business pricing/stock invariants, credential verification, lockout logic, token issuance/consumption, and `runInTransaction(...)` boundaries.
6. **Repositories (`src/server/repositories/*`):**
   - Pure MySQL data-access functions executing parameterized SQL queries via `queryRows`, `queryOne`, and `executeSql`.

### 3.2 Ambient `AsyncLocalStorage` Transactions (`src/server/db/client.ts`)
- `txStorage = new AsyncLocalStorage<PoolConnection>()` transparently shares an active transaction connection across multiple repository calls inside `runInTransaction(fn)`.
- Every repository function reads `getExecutor()`, which returns `txStorage.getStore() ?? getPool()`. Nested `runInTransaction` calls detect an existing connection and reuse it rather than opening a second connection, guaranteeing atomicity with zero manual connection-passing boilerplate.

---

## 4. Database Configuration & Repository Layer

### 4.1 Connection Pool & Session Store
- **Pool Configuration (`src/server/db/client.ts`):** Singleton `mysql2/promise` pool configured with `waitForConnections: true`, `connectionLimit: 10`, `queueLimit: 0`, `timezone: 'Z'`, and `decimalNumbers: true`.
- **Identifier Safety (`src/server/config/env.ts`):** `DB_NAME` is validated against `/^[a-zA-Z0-9_]+$/` at module load to prevent SQL identifier injection when creating/selecting the schema.
- **Session Store (`src/server/db/sessionStore.ts`):** `MySQLSessionStore` extends `express-session`'s `Store` implementing `get`, `set`, `destroy`, `touch`, and `clear` against the `sessions` table (`sid`, `sess`, `expired_at`), purging expired rows on read if `expired_at <= Date.now()`.

### 4.2 Repository Modules (`src/server/repositories/`)

| Repository | Owned Tables | Key Responsibilities |
| :--- | :--- | :--- |
| **`userRepository.ts`** | `users`, `user_addresses`, `orders` (join) | Lookup by ID/email, `getAuthState` (`token_version`/`status`/`deleted_at`), `create`, `updateProfile`, `updatePassword` (increments `token_version`), `markEmailVerified`, `recordLoginFailure` / `recordLoginSuccess`, address CRUD, customer analytics (`ordersCount`, `totalSpent`), soft delete (`deleteById`) & restore (`restoreById`) |
| **`adminRepository.ts`** | `admins` | Operator lookup, `getAuthState`, `listAll`, `create`, `update` (increments `token_version` on password change), `updateRoleOrStatus` (increments `token_version` on suspension or role change), brute-force failure tracking |
| **`authTokenRepository.ts`** | `auth_tokens` | `issueToken` (invalidates prior unused tokens of same purpose and inserts SHA-256 hash), `consumeToken` (transactional `FOR UPDATE` row lock verifying expiry & single-use) |
| **`productRepository.ts`** | `products`, `product_variants`, `product_gallery`, `product_reviews` | Multi-filter catalog queries & facets, product hydration (variants + gallery), paged/filtered reviews, transactional `addReview` (recalculates product `rating` and `review_count`), admin variant inventory queries, `createProductWithVariant`, `updateProductAndVariant`, `decrementVariantStock` (guards `stock_qty >= qty`), `restoreVariantStock`, `incrementSalesCount`, soft-delete & restore variants |
| **`cartRepository.ts`** | `cart_items`, `promo_codes` | Joined active catalog hydration, owner-scoped `upsertItem` (`ON DUPLICATE KEY UPDATE`), qty updates, deletion, transactional `mergeGuestCart`, active promo code lookup |
| **`wishlistRepository.ts`** | `wishlist_items` | Active product ID retrieval (filtering soft-deleted products), atomic wishlist `toggle`, transactional `mergeGuestWishlist` |
| **`orderRepository.ts`** | `orders`, `order_items` | `createOrderWithItems` (assigns deterministic `ORD-${1000 + insertId}` code after insert), `findByIdempotencyKey`, filtered/sorted pagination (`findPaged`), `findByCodeAndEmail`, `findByCode`, `updateStatus` |
| **`messageRepository.ts`** | `support_messages` | `create`, searched/sorted pagination (`findAllPaged`), soft delete (`deleteById`), active count |
| **`idempotencyRepository.ts`** | `idempotency_keys` | `findValid` (checks unexpired `expires_at > NOW`), `save` (`ON DUPLICATE KEY UPDATE` with 24h default TTL) |

*(Note: Full schema DDL, column types, keys, indexes, and ERD are detailed in [`DATABASE_DOCUMENTATION.md`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/DATABASE_DOCUMENTATION.md).)*

---

## 5. Controllers & Services Matrix

| Domain | Controller (`src/server/controllers/`) | Service (`src/server/services/`) | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **Auth** | `authController.ts` (`me`, `login`, `register`, `logout`, `logoutAll`, `forgotPassword`, `resetPassword`, `verifyEmail`, `resendVerification`) | `authService.ts` | Customer authentication, guest bag/wishlist merge on login/register, lockout enforcement, password reset & email verification tokens, global session revocation (`token_version + 1`) |
| **Account** | `accountController.ts` (`updateProfile`, `changePassword`, `addAddress`, `removeAddress`) | `accountService.ts` | Profile email uniqueness checks, current-password verification, password rotation returning new Bearer JWT + updating `req.session.user.tokenVersion`, default-address assignment |
| **Products** | `productController.ts` (`list`, `detail`, `listReviews`, `createReview`) | `productService.ts` | Catalog pagination & facet aggregation, product detail with `related` (up to 3 same category) and `recommended` (up to 4), review pagination & verified-buyer tagging (`userId !== null`) |
| **Cart** | `cartController.ts` (`get`, `add`, `updateQty`, `remove`) | `cartService.ts` | Owner resolution (`user:<id>` or `guest:<uuid>`), variant stock validation (`<= variant.stock_qty`), promo discount calculation, shipping & 5% tax calculation |
| **Wishlist** | `wishlistController.ts` (`get`, `toggle`) | `wishlistService.ts` | Validates active product existence and toggles owner wishlist entry |
| **Orders** | `orderController.ts` (`checkout`, `list`, `track`, `cancel`) | `orderService.ts` | Registered-user checkout check (`if (!input.userId)`), transactional stock deduction + sales count bump + cart clearing, public order lookup, order cancellation for `pending`/`confirmed` orders |
| **Contact** | `contactController.ts` (`submit`) | `contactService.ts` | Captures authenticated user identity or guest form fields into `support_messages` |
| **Admin** | `adminController.ts` (17 handlers) | `adminService.ts` | Admin login/lockout, 7-day dashboard KPIs, order/payment updates, inventory CRUD/soft-delete/restore, customer suspension/archival, support inbox triage, operator provisioning & RBAC edits |

---

## 6. Authentication, Authorization & Middleware

### 6.1 Dual Authentication Strategy (`src/server/middleware/auth.ts` & `src/server/utils/jwt.ts`)
- **JWT Format:** Custom zero-dependency HS256 HMAC-SHA256 signer (`signAuthJwt`) using `JWT_SECRET` (default TTL: `JWT_TTL_SECONDS = 604800` / 7 days). Verified with `crypto.timingSafeEqual` and payload structure checks (`sub`, `type: 'user' | 'admin'`, `email`, `role`, `tv`, `iat`, `exp`).
- **Resolution Precedence (`resolveRequestAuth`):** Executed once per API request via `attachOptionalAuth` on `apiRouter`:
  1. Checks `Authorization: Bearer <token>` first. Validates signature & expiration, queries fresh account auth state (`userRepository.getAuthState` or `adminRepository.getAuthState`), rejects deleted (`deleted_at IS NOT NULL`), suspended (`status === 'suspended'`), or stale tokens (`state.tokenVersion !== payload.tv`) by storing `_userAuthError` / `_adminAuthError`.
  2. Otherwise falls back to Express session (`req.session.user` / `req.session.admin`), performing the exact same active/status/`tokenVersion` checks against MySQL and deleting invalid session keys.
- **Anonymous Owner Context (`getOwnerContext`):** Returns `user:<id>` when `req.authUser` or `req.session.user` exists; otherwise initializes and returns `guest:<session.guestId>` (`crypto.randomUUID()`).

### 6.2 RBAC Permissions (`src/shared/permissions.ts`)

| Admin Role (`AdminRole`) | Label | Granted Permissions (`Permission[]`) |
| :--- | :--- | :--- |
| `super_admin` | Super Admin | `dashboard:read`, `orders:read`, `orders:update`, `products:read`, `products:write`, `products:delete`, `customers:read`, `customers:manage`, `customers:delete`, `messages:read`, `messages:delete`, `admins:manage` |
| `manager` | Store Manager | All permissions **except** `admins:manage` and `customers:delete` |
| `inventory_clerk` | Inventory Clerk | `dashboard:read`, `products:read`, `products:write` |
| `support` | Support Specialist | `dashboard:read`, `orders:read`, `orders:update`, `customers:read`, `messages:read`, `messages:delete` |

*(Note: `requireUserRole` and `requireAdminRole` helper factories are exported in `src/server/middleware/auth.ts`, though all protected routes currently enforce `requireUserApi`, `requireAdminApi`, or `requirePermission(permission)`.)*

### 6.3 Cross-Cutting Middleware

| Middleware | File | Mechanism & Limits |
| :--- | :--- | :--- |
| **`requestContextMiddleware`** | `utils/apiResponse.ts` | Echoes valid `X-Request-Id` header or generates `crypto.randomUUID()`, sets `X-Request-Id` and `X-API-Version: v1` |
| **`globalApiRateLimiter`** | `middleware/rateLimiter.ts` | Sliding window **300 requests / 60s** per IP; skips `/health`, `/docs*`, `/openapi.json`; emits `RateLimit-{Limit,Remaining,Reset}` and `Retry-After` headers |
| **`authAttemptRateLimiter`** | `middleware/rateLimiter.ts` | Sliding window **10 attempts / 15m** keyed by `<ip>:<lowercased_email>` (used on `/auth/login`, `/auth/register`, `/admin/login`) |
| **`sensitiveActionRateLimiter`** | `middleware/rateLimiter.ts` | Sliding window **8 requests / 15m** keyed by `<ip>:<baseUrl><path>` (used on password reset & email verification endpoints) |
| **`validateRequest(schema)`** | `middleware/validate.ts` | Validates `params`, `query`, and `body` rules (`required`, `type`: `string`/`number`/`integer`/`boolean`/`email`/`hexColor`/`enum`, `minLength`, `maxLength`, `min`, `max`, `matchField`) returning `400 VALIDATION_ERROR` with field map `details` |
| **`idempotent({ ttlHours })`** | `middleware/idempotency.ts` | Reads `Idempotency-Key` header or `body.idempotencyKey` (<= 128 chars), scopes by `METHOD:baseUrl+path:actor`, computes SHA-256 over canonical sorted JSON (`params`, `body`, `file` metadata). Replays prior `2xx` JSON with `X-Idempotency-Replayed: true`, or throws `409 IDEMPOTENCY_CONFLICT` on payload mismatch |
| **`errorMiddleware`** | `middleware/errorHandler.ts` | Normalizes `AppError`, malformed JSON `SyntaxError`, `MulterError` (`LIMIT_FILE_SIZE`), upload filter errors, and MySQL `ER_DUP_ENTRY` (`1062 -> 409`) & FK (`1451/1452 -> 409`) into `ApiErrorEnvelope` |

---

## 7. Core Business Logic, Pricing & Uploads

### 7.1 Cart Totals, Shipping & Promos (`src/shared/constants.ts`, `cartService.ts`)
- **Product Savings:** `originalSubtotal - subtotal` across items with `original_price > price`.
- **Promo Discount (`promo_codes` table):** Active row matched case-insensitively (`active = 1`). Requires `subtotal >= min_subtotal`:
  - `'percent'`: `Math.round((subtotal * value) / 100)` (e.g., `STUDIO10`: `10%` at `$1,000+` subtotal).
  - `'fixed'`: `Math.min(value, subtotal)` (e.g., `WELCOME50`: `$50` off at `$500+` subtotal).
- **Discounted Subtotal:** `Math.max(0, subtotal - discountAmount)`.
- **Shipping Cost (when cart non-empty):**
  - `'pickup'`: `$0`
  - `'express'`: `$29` (`EXPRESS_SHIPPING_FEE`)
  - `'standard'`: `$0` if `discountedSubtotal >= 1000` (`FREE_SHIPPING_THRESHOLD`), else `$15` (`STANDARD_SHIPPING_FEE`).
- **Tax & Total:** `taxAmount = Math.round(discountedSubtotal * 0.05)` (`TAX_RATE = 0.05`); `totalAmount = discountedSubtotal + shippingCost + taxAmount`.

### 7.2 File & Image Upload (`src/server/config/upload.ts`)
- `uploadProductImage` uses Multer `diskStorage` writing files to `UPLOAD_DIR` (`public/images/img/dell`, auto-created recursively on import).
- **Filename Sanitization:** `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`.
- **Constraints:** `fileSize` limit of `5 * 1024 * 1024` bytes (5 MB); `fileFilter` requires `file.mimetype.startsWith('image/')`.
- Used only on `POST /api/v1/admin/products` with field name `img_name`. If omitted, defaults to `'Alienware.png'`.

---

## 8. Security, Email & Background Job Notes

### 8.1 Security Controls Implemented
- **Password Security:** Bcrypt hashing (`bcryptjs`, cost 10) for users and admins; passwords never serialized in API responses or JWT payloads.
- **Brute-Force Defense:** Layered protection combining sliding-window `authAttemptRateLimiter` (10 req / 15m per IP+email) with database-persisted account lockouts (5 failed attempts -> 5-minute `locked_until` returning `423 ACCOUNT_LOCKED`, warning customers when <= 2 attempts remain).
- **Instant Revocation:** Changing password, resetting password, suspending/deleting accounts, changing admin roles, or calling `/auth/logout-all` increments `token_version` (`tv`), immediately invalidating both existing Bearer JWTs and MySQL sessions.
- **Single-Use Token Hashing:** Reset and email verification raw 32-byte hex tokens are never persisted; only SHA-256 digests are stored in `auth_tokens` and consumed atomically inside transactions (`SELECT ... FOR UPDATE`).
- **SQL Injection Prevention:** All queries in `src/server/repositories/` use parameterized `?` placeholders; dynamic SQL sort clauses strictly map whitelist `switch` tokens.

### 8.2 Email & Notifications
- **Not implemented via external provider:** There is no SMTP/Nodemailer/SendGrid integration. In non-production (`NODE_ENV !== 'production'`), `forgotPassword`, `register`, and `resendVerification` include `previewUrl` and `devToken` / `devVerificationToken` inside the JSON response for development testing. In production (`IS_PRODUCTION === true`), those fields are omitted.

### 8.3 Background Jobs, Queues & Scheduled Tasks
- **Not implemented:** The runtime executes no background workers, cron jobs, or message queues. Database seeding (`npm run db:seed`), inspection (`npm run db:inspect`), JSON snapshots (`npm run db:backup`), and JSON restores (`npm run db:restore`) are invoked manually via `tsx` scripts (plus automatic `seedDatabase()` execution once on server startup).
