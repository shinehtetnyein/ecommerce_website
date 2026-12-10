# System Workflows — Vanguard Atelier

This document details the runtime communication, authentication, shopping, checkout, and administrative workflows across the React client, Express API, and MySQL database.

---

## 1. Front-End to Back-End Communication & API Request Lifecycle

Every API call in the front-end passes through `apiRequest()` ([`src/client/lib/api.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/lib/api.ts)) and traverses the Express middleware chain before reaching MySQL.

```mermaid
sequenceDiagram
    autonumber
    participant UI as React Component
    participant Client as apiRequest (api.ts)
    participant Express as Express Pipeline (app.ts & routes/index.ts)
    participant Auth as resolveRequestAuth (auth.ts)
    participant Guard as Route Guards / Validate / Idempotent
    participant Svc as Service + Repository
    participant DB as MySQL Pool

    UI->>Client: Call e.g. apiRequest("/api/orders/checkout", opts)
    Client->>Client: Normalize "/api/*" -> "/api/v1/*"
    Client->>Client: Attach Bearer JWT (va_admin_token for /admin*, else va_user_token)
    Client->>Express: HTTP Request (with connect.sid cookie & JSON/FormData)
    Express->>Express: requestContextMiddleware (X-Request-Id, X-API-Version)
    Express->>Express: MySQLSessionStore loads session from `sessions` table
    Express->>Express: globalApiRateLimiter (300 req / 60s per IP)
    Express->>Auth: attachOptionalAuth -> verify JWT or session & check token_version
    Auth->>DB: Query users/admins auth state
    Auth-->>Express: Attach req.authUser / req.authAdmin
    Express->>Guard: requireUserApi / requirePermission / validateRequest / idempotent
    alt Guard or Validation Fails
        Guard-->>Express: next(AppError)
        Express-->>Client: errorMiddleware JSON ApiErrorEnvelope (4xx)
    else Passes
        Guard->>Svc: Execute controller -> service -> repository SQL
        Svc->>DB: Query / Transaction
        DB-->>Svc: Rows / ResultSetHeader
        Svc-->>Express: sendSuccess(res, data, status)
        Express-->>Client: ApiSuccessEnvelope (success: true, data)
    end
    alt 401 INVALID_TOKEN or TOKEN_REVOKED
        Client->>Client: Clear token from localStorage
    end
    Client-->>UI: Unwrapped `data` or throws ApiClientError
```

---

## 2. User Registration, Login & Guest Merge Workflow

When a user signs up or logs in on `/account` (`AccountPage` + `GuestAccountView`), existing anonymous browsing items (`cart_items` and `wishlist_items` linked to `guest:<session.guestId>`) are atomically merged into their newly authenticated `user:<userId>` scope.

```mermaid
flowchart TD
    A["Visitor adds items while unauthenticated (ownerKey = guest session UUID)"] --> B{"User Action on /account"}

    B -->|"Create Account"| C["POST /api/v1/auth/register - Validate name, email, password match"]
    C --> D["Hash password (bcrypt cost 10) and insert user row (unverified)"]
    D --> E["mergeGuestCart and mergeGuestWishlist in MySQL transaction"]
    E --> F["Issue 24h email_verification SHA-256 token in auth_tokens"]

    B -->|"Sign In"| G["POST /api/v1/auth/login - Check deleted_at, status, locked_until"]
    G --> H{"Password matches hash?"}
    H -->|"No"| I["Increment failed_login_attempts - Lock 5 min at 5 failures (423)"]
    H -->|"Yes"| J["Reset failed_login_attempts = 0 and record last_login_at"]
    J --> K["mergeGuestCart and mergeGuestWishlist in MySQL transaction"]

    F --> L["Set req.session.user and Sign HS256 JWT (tv = token_version)"]
    K --> L
    L --> M["Client saves va_user_token and refreshes auth, cart, wishlist, and orders"]
```

---

## 3. Password Reset & Session Revocation Workflows

### 3.1 Forgot Password & Single-Use Reset
1. User enters email on `/reset-password` -> `POST /api/v1/auth/forgot-password` (`sensitiveActionRateLimiter`: 8 req / 15m).
2. `authService.forgotPassword` checks active non-suspended account; if found, calls `authTokenRepository.issueToken`:
   - Marks prior unused `password_reset` tokens for that user as used (`used_at = NOW()`).
   - Generates 32-byte crypto random token, stores only its SHA-256 hex digest in `auth_tokens` (`ttlMinutes: 30`).
   - Returns generic confirmation message (plus `previewUrl` and `devToken` only when `NODE_ENV !== 'production'`).
3. User submits new password + token -> `POST /api/v1/auth/reset-password`:
   - `authTokenRepository.consumeToken` locks the matching unexpired, unused token row (`FOR UPDATE`) and sets `used_at`.
   - `userRepository.updatePassword` saves new bcrypt hash, clears `locked_until` / `failed_login_attempts`, and **increments `token_version`**, revoking all previously issued JWTs and sessions.

### 3.2 "Sign Out All Devices" (`POST /api/v1/auth/logout-all`) & Password Change (`PUT /api/v1/account/password`)
- Calling `/auth/logout-all` increments `users.token_version` and removes `req.session.user`; subsequent requests from any browser or API client carrying an old `tv` claim fail in `resolveRequestAuth` with `401 TOKEN_REVOKED` / `SESSION_REVOKED`, and `apiRequest` clears `va_user_token`.
- Calling `PUT /account/password` increments `token_version` **and** returns a freshly signed JWT (`tv = nextTokenVersion`) plus updates `req.session.user.tokenVersion` so the current session stays signed in while every other device is revoked.

---

## 4. Product Browsing, Filtering & Smooth Transition Workflow

1. **Header Search (`SearchOverlay`):** Pressing `/` or clicking Search opens `<Dialog>`. Typing updates `query`, debounced by `200ms` via `useDebounce`, aborting in-flight fetches with `AbortController` and fetching `GET /api/v1/products?q=...&limit=6&page=1`. Scrolling to the bottom triggers `useIntersectionObserver` for incremental loading.
2. **Home Collection Switching (`HomePage`):** Clicking `Best Sellers` / `New Arrivals` / `Trending` / `Recommended` switches `activeTab`, keeps previous cards smoothly dimmed inside `<SmoothContent transitionKey={displayedTab} busy={loading}>`, and updates `displayedTab` only after data resolves so `AnimatePresence mode="wait"` animates fresh data smoothly without showing a flicker skeleton.
3. **Catalog Filtering & Paging vs. Infinite Scroll (`ShopPage`):**
   - `ShopPage` keeps filters (`category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `inStock`, `q`, `sort`) synced to URL search params (`replace: true`).
   - In **Pages** mode (`browseMode === 'paged'`), `fetchPage` equals `page` (`1..N`) and `Pagination` controls navigate pages cleanly.
   - In **Infinite** mode (`browseMode === 'infinite'`), `fetchPage` stays `1` on `fetchProducts`, and clicking **Load More Models** or intersecting `sentinelRef` invokes `loadMoreInfinite`, fetching `page + 1`, deduplicating items by `id`, and appending to `infiniteItems` cleanly without resetting page 1.
4. **Page Transitions (`App.tsx` + `PageTransition.tsx`):** Route changes between top-level storefront paths trigger `<PageTransition>` slide-fade transitions (`280ms` enter / `160ms` exit, freezing exiting route's `UNSAFE_LocationContext` until exit finishes and resetting scroll to top), while filter tweaks inside `/shop` preserve page state without re-triggering page transitions.

---

## 5. Shopping Bag & Registered-User Checkout Workflow

- **Adding Items (Non-Intrusive):** Clicking **Add** (`ProductCard`), **Add to Bag** (`QuickViewModal`, `ProductDetailPage`) calls `StoreContext.addToCart(productId, color, qty, false)` -> `POST /api/v1/cart`. Cart state updates and shows a toast without automatically popping open `CartDrawer` (`openDrawer = false`). Users open the right-panel `CartDrawer` on demand from the navbar bag button.
- **Registered Checkout Gate:** Guests cannot complete orders (`ProtectedRoute` on `/checkout` displays Sign-In prompt; `CartDrawer` & `CartPage` display **"Sign In to Checkout"**; `POST /api/v1/orders/checkout` enforces `requireUserApi` + `if (!input.userId)`).

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Registered Customer
    participant Checkout as CheckoutPage (5 Steps)
    participant Idem as idempotent() Middleware
    participant OrderSvc as orderService.checkout
    participant DB as MySQL Transaction

    Customer->>Checkout: Complete Steps 1–4 & Click "Place Order"
    Checkout->>Idem: POST /api/v1/orders/checkout (body + idempotencyKey)
    Idem->>DB: Query `idempotency_keys` (scopeKey, idemKey)
    alt Cached 2xx exists with identical payload hash
        Idem-->>Checkout: Replay cached 201 JSON (X-Idempotency-Replayed: true)
    else Payload hash differs for same key
        Idem-->>Checkout: 409 IDEMPOTENCY_CONFLICT
    else New Key
        Idem->>OrderSvc: Execute checkout inside runInTransaction
        OrderSvc->>DB: Check orders.(owner_key, idempotency_key)
        OrderSvc->>DB: Compute server CartSummary (promos, shipping, 5% tax)
        loop For each cart item
            OrderSvc->>DB: UPDATE product_variants SET stock_qty = stock_qty - qty WHERE id=? AND stock_qty >= qty
            alt AffectedRows != 1
                OrderSvc-->>DB: ROLLBACK & throw 409 Insufficient stock
            end
            OrderSvc->>DB: Increment products.sales_count
        end
        OrderSvc->>DB: INSERT orders -> UPDATE order_code = ORD-(1000+id)
        OrderSvc->>DB: INSERT order_items snapshot rows
        OrderSvc->>DB: DELETE cart_items WHERE owner_key=?
        OrderSvc-->>Idem: 201 Created { order }
        Idem->>DB: Persist response in `idempotency_keys` (24h TTL)
        Idem-->>Checkout: 201 Order Envelope
        Checkout->>Checkout: Advance to Step 5 ConfirmationView & refreshCart()
    end
```

### Order Tracking & Customer Cancellation
- **Tracking (`/orders/track`):** Any customer with an order reference (`ORD-1003`) and order email can query `GET /api/v1/orders/track` to inspect the 5-step status bar (`pending -> confirmed -> processing -> shipped -> delivered`) and payment verification status.
- **Cancellation (`POST /api/v1/orders/:orderId/cancel`):** Allowed only for `'pending'` or `'confirmed'` orders owned by `ownerKey` or `userId`. Inside `runInTransaction`, restores variant `stock_qty` for every line item in `order_items` and sets `order_status = 'cancelled'`.

---

## 6. Administrative Workflows (`/admin`)

1. **Operator Login & Session Verification:**
   - Visiting `/admin` triggers `GET /api/v1/admin/me`. Unauthenticated operators see `AdminLoginView`.
   - Submitting credentials calls `POST /api/v1/admin/login` (separate `va_admin_token` in `localStorage` + `req.session.admin` cookie, subject to 5-failure 5-minute lockouts and rate limiting).
   - Once signed in, `AdminSidebar` and header actions filter strictly using `hasPermission(admin.permissions, ...)`, and permitted datasets are fetched cleanly via `AbortController`-managed hooks.
2. **Inventory Lifecycle (Products & Variants):**
   - **Create Product (`POST /admin/products`):** Multer writes optional uploaded image (`<= 5 MB`) to `public/images/img/dell/`, then transactionally inserts rows into `products`, `product_gallery`, and initial `product_variants`, protected by `idempotent()`.
   - **Add / Edit Variant (`POST /admin/products/:id/variants`, `PUT /admin/products/:pid/variants/:pdId`):** Updates catalog metadata (`name`, `category`, `brand`, `price`) and SKU details (`color`, `hex`, `stock_qty`).
   - **Soft Delete & Restore (`DELETE` / `POST .../restore`):** Sets or clears `product_variants.deleted_at`; soft-deleted SKUs remain inspectable under the **"Archived (Soft Deleted)"** filter in `ProductsTab`.
3. **Order Fulfillment (`PATCH /admin/orders/:orderId/status`):** Allows operators with `orders:update` to advance `order_status` (`pending`..`delivered` / `cancelled`) and `paymentStatus` (`pay_on_delivery`, `awaiting_transfer`, `pending_verification`, `verified`).
4. **Customer Moderation & RBAC Management:**
   - Operators with `customers:manage` / `customers:delete` can suspend/reactivate customers (`PATCH /admin/customers/:id`, invalidating customer tokens on suspend) or soft-delete/restore them (`DELETE` / `POST .../restore`).
   - `super_admin` operators (`admins:manage`) can provision new operators (`POST /admin/accounts`) and update team roles or active/suspended status (`PATCH /admin/accounts/:id`), blocked by service checks from suspending or demoting themselves.
