# Code Quality Audit & Technical Recommendations

> **Audit Scope:** This report analyzes the existing source code of `ecommerce_website` as directly observed. Existing behavior is clearly separated from recommended future improvements. **No code modifications were made for these recommendations.**

---

## 1. Current Architecture & Code Organization Strengths

- **Clean Layered Separation:** Strict boundaries between Express routers (`src/server/routes/`), controllers (`controllers/`), domain services (`services/`), and parameterized SQL repositories (`repositories/`), using `src/shared/` to eliminate type and enum drift between front-end and back-end.
- **Zero-Boilerplate Transaction Propagation:** Using `AsyncLocalStorage` in `runInTransaction()` ([`src/server/db/client.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/client.ts)) allows multi-repository operations (`orderService.checkout`, `productRepository.addReview`, guest cart merges) to execute atomically without manual connection threading.
- **Thoughtful Accessibility & Native Standards:** Accessible `FormField` error linking, `noValidate` forms with `focusFirstInvalidControl`, native top-layer `<dialog>` modals/drawers, system/light/dark `meta[name="color-scheme"]` theming without FOUC, and OS `reducedMotion` compliance.

---

## 2. Verified Bugs & Implementation Discrepancies

### 2.1 Admin Cancelling an Order Does Not Restore Variant Stock
- **Existing Implementation:** Customer self-cancellation in `orderService.cancelOrder` ([`src/server/services/orderService.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/services/orderService.ts#L190-L217)) iterates over `order.rawItems` and calls `productRepository.restoreVariantStock(...)` inside a transaction before setting `order_status = 'cancelled'`. In contrast, admin status updates via `adminService.updateOrderStatus` ([`src/server/services/adminService.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/services/adminService.ts#L173-L194)) call `orderRepository.updateStatus` directly without restoring variant stock when `order_status` transitions to `'cancelled'`.
- **Recommendation:** Wrap admin status transitions in `runInTransaction` inside `adminService.updateOrderStatus`, restoring variant `stock_qty` when moving from a non-cancelled state to `'cancelled'` (and guarding/disallowing or deducting inventory cleanly if moving out of `'cancelled'`).

### 2.2 Undefined CSS Custom Property `--accent-soft`
- **Existing Implementation:** Seven UI elements reference `bg-[var(--accent-soft)]` — [`AccountPage.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/pages/AccountPage.tsx#L318) (VIP badge), [`AdminSidebar.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/features/admin/AdminSidebar.tsx#L141) (role pill), [`CustomersTab.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/features/admin/CustomersTab.tsx#L144) (VIP/Active badges), and [`SettingsTab.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/features/admin/SettingsTab.tsx#L119) — yet `--accent-soft` is not defined in [`src/client/index.css`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/index.css). These pills render with transparent backgrounds.
- **Recommendation:** Define `--accent-soft` in light/dark CSS variable blocks inside `src/client/index.css` (e.g., `rgb(99 102 241 / 0.14)`), or standardize on the existing unused [`Badge.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/components/ui/Badge.tsx) UI primitive.

### 2.3 Misleading Copy on Soft-Delete Customer Dialog & Archived SKU Counter
- **Existing Implementation:**
  - In [`AdminPage.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/pages/AdminPage.tsx#L949-L958), the confirmation modal states `"Delete customer account? Permanently delete customer ... This cannot be undone."`, even though `DELETE /api/v1/admin/customers/:id` performs a soft delete (`deleted_at = NOW()`) reversible via the **Restore** action in [`CustomersTab.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/features/admin/CustomersTab.tsx#L186-L192).
  - In [`ProductsTab.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/features/admin/ProductsTab.tsx#L90), the counter always says `{pagination.totalItems} active SKU variant(s)` even when filtering by `'archived'`.
- **Recommendation:** Align dialog copy with `"Archive customer account?"` and reflect the active filter label in the inventory count.

### 2.4 Cart Mutation Resetting Promo & Delivery State
- **Existing Implementation:** `cartService.updateItemQty` passes `deliveryMethod` and `promoCode` back into `getSummary`, whereas `cartService.addItem` and `cartService.removeItem` ([`src/server/services/cartService.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/services/cartService.ts#L112-L144)) invoke `this.getSummary(ownerKey)` with default `'standard'` delivery and no promo code. Consequently, removing an item on `CartPage` clears active shipping estimate & promo savings in UI state until re-applied.
- **Recommendation:** Accept optional `deliveryMethod` and `promoCode` on `DELETE /api/v1/cart/:id` and `POST /api/v1/cart`, and forward `cart.deliveryMethod` / `cart.appliedPromo?.code` from `StoreContext.removeCartItem` and `addToCart`.

### 2.5 OpenAPI 3.1 Specification Drift
- **Existing Implementation:** [`src/server/docs/openapi.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/docs/openapi.ts) omits three active endpoints defined in [`adminRoutes.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/routes/adminRoutes.ts): `POST /admin/logout`, `POST /admin/products/:id/variants`, and `PUT /admin/profile`. Additionally, `/auth/reset-password` marks `password_confirmation` optional in OpenAPI while `authService.resetPassword` enforces equality against it.
- **Recommendation:** Update `openApiSpec` to document the missing routes and align required fields cleanly with `validateRequest` and service rules.

### 2.6 Double Initial Product Load in Admin Console
- **Existing Implementation:** In [`AdminPage.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/pages/AdminPage.tsx#L256-L266), `loadProducts` lists `newVar.product_id` in its `useCallback` dependency array and updates `newVar.product_id` inside `loadProducts` when empty. Upon login, changing `newVar.product_id` from `''` triggers `useEffect` (`[admin, loadProducts]`) to fetch `/api/admin/products` twice.
- **Recommendation:** Remove `newVar.product_id` from `loadProducts` dependencies and use a functional `setNewVar((prev) => prev.product_id ? prev : ...)` update instead.

---

## 3. Security Considerations & Recommendations

| Area | Current Implementation | Security Consideration / Risk | Recommended Improvement |
| :--- | :--- | :--- | :--- |
| **Prod Secrets Fallback** | `env.ts` falls back to `crypto.randomBytes(32)` if `SESSION_SECRET` / `JWT_SECRET` are unset in prod | Invalidates all sessions and JWTs on server restarts or across load-balanced nodes | Fail fast at startup in `IS_PRODUCTION` if secrets are missing or weak |
| **Session Cookie Flags** | `app.ts` sets `httpOnly: true`, `sameSite: 'lax'`, `saveUninitialized: true` | `secure` cookie flag is unset; `saveUninitialized: true` creates DB rows for every anonymous visit/bot | Set `cookie.secure = IS_PRODUCTION` (when HTTPS/proxy terminated) and `saveUninitialized: false` (initializing session only on guest cart/wishlist/auth writes) |
| **Logout & Admin Tokens** | `/auth/logout` and `/admin/logout` clear `req.session.*` only | Previously issued 7-day Bearer JWTs remain valid until expiration unless `/auth/logout-all` is called; admins have no `logout-all` | Add `POST /api/v1/admin/logout-all`, and consider optionally bumping `token_version` or tracking short-lived access + refresh tokens |
| **Prefilled Demo Credentials** | `GuestAccountView.tsx` and `AdminLoginView.tsx` prefill demo emails/passwords in JSX state and show demo banners | Ships hardcoded operator/customer demo credentials inside production client bundles | Restrict prefilled demo credentials and credential hints strictly to `import.meta.env.DEV` |
| **Email Verification on Change** | `accountService.updateProfile` updates `users.email` without resetting `email_verified_at` | A verified account can change its email to an unverified address while remaining marked `emailVerified: true` | Clear `email_verified_at = NULL` and issue a fresh verification token whenever `email` changes |
| **Upload Validation & Cleanup** | `upload.ts` trusts `file.mimetype.startsWith('image/')`; `adminRoutes` runs Multer before `validateRequest` & `idempotent` | Allows `image/svg+xml` uploads; invalid payloads leave orphaned image files on disk | Restrict to safe raster extensions/MIME (`png`/`jpeg`/`webp`/`avif`), verify magic bytes, and unlink `req.file.path` on validation/service error |
| **Rate Limiter Storage** | `rateLimiter.ts` tracks timestamps in an in-memory `Map` | Keys never expire when traffic stops (unbounded memory growth); ineffective across multiple instances | Add periodic expired-key pruning or back rate limits with Redis |
| **Security Headers** | Express app does not mount `helmet` or `cors` | Missing standard headers (`X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy`, `Referrer-Policy`) | Add `helmet` tuned for Swagger UI and Google Fonts |
| **Endpoint Rate/Guard Gaps** | `/contact`, `/products/:id/reviews`, and `/orders/:orderId/cancel` lack `sensitiveActionRateLimiter`; `cancel` allows guest session fallback | Public review/contact spam and unthrottled cancel attempts | Apply rate limiting to review/contact submissions; verify whether `/orders/:orderId/cancel` should also require `requireUserApi` now that checkout requires login |

---

## 4. Performance & Scalability Considerations

1. **In-Memory Dashboard Aggregation (`adminService.getDashboard`):**
   - *Current:* Calls `orderRepository.findAll('all')` (which fetches all order rows and hydrates all `order_items`) in Node.js memory solely to sum revenue, count pending orders, slice 6 recent orders, and compute a 7-day bar chart in server local time.
   - *Recommendation:* Replace with dedicated SQL aggregate queries (`SUM`, `COUNT`, `GROUP BY DATE(created_at)`) + `LIMIT 6` for recent orders.
2. **Eager Loading in `/admin` (`AdminPage.tsx`):**
   - *Current:* Mounts `useEffect` hooks for Dashboard, Orders, Products, Customers, Messages, and Team Accounts simultaneously upon authentication regardless of which tab the operator is viewing.
   - *Recommendation:* Lazy-load tab datasets when `activeTab` becomes active (plus initial `dashboard` KPIs for sidebar badges).
3. **Unbounded Table Growth (`sessions`, `auth_tokens`, `idempotency_keys`):**
   - *Current:* Expired sessions are pruned only lazily on single-row `get()`, while expired `auth_tokens` and `idempotency_keys` rows are never deleted automatically.
   - *Recommendation:* Add a periodic maintenance job or SQL cleanup script to purge rows where `expired_at < NOW()` / `expires_at < NOW()`.
4. **Recently Viewed Query (`ProductDetailPage.tsx`):**
   - *Current:* Fetches `GET /api/products?limit=24` and filters client-side by `recentlyViewedIds`. Products outside the first 24 sorted items are skipped.
   - *Recommendation:* Support `GET /api/v1/products?ids=1,2,3` or resolve recent items individually.
5. **Concurrent Idempotency Race Window (`idempotency.ts`):**
   - *Current:* Checks `idempotencyRepository.findValid(...)` before calling `next()`, and inserts only inside the `res.json` wrapper after completion. Simultaneous duplicate POST requests arriving milliseconds apart can both execute before the first writes the cache row (checkout specifically prevents duplicate orders via MySQL's `UNIQUE KEY uniq_orders_owner_idempotency`).
   - *Recommendation:* Insert an in-flight lock record inside `idempotency_keys` (or check a transaction-locked `status = 'processing'`) before executing non-checkout idempotent handlers (`POST /admin/products`, `POST /orders/:orderId/cancel`).

---

## 5. Code Reusability, Cleanup & Missing Documentation/Tooling

### Unused / Legacy Symbols Observed in Source
- `requireUserRole` and `requireAdminRole` in [`src/server/middleware/auth.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/middleware/auth.ts#L288-L366) — exported helpers with no route callers.
- `Badge` component in [`src/client/components/ui/Badge.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/components/ui/Badge.tsx) — unused UI primitive while status pills are duplicated across `AccountPage`, `CustomersTab`, and `SettingsTab`.
- Unpaged legacy service/repository methods retained alongside `*Paged` versions: `adminService.listOrders`, `adminService.listInventory`, `adminService.listCustomers`, `adminService.listMessages`, `orderRepository.findForUserOrOwner`, `productRepository.findAdminVariants`, `userRepository.listCustomersWithStats`, and `messageRepository.findAll`.
- Legacy Laravel/PHP file associations (`*.blade.php`, `*.php`, `.styleci.yml`) in [`.gitattributes`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/.gitattributes) and unused `docker-compose.yml` reference in [`.editorconfig`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/.editorconfig).

### Missing Engineering Tooling & Production Capabilities
1. **Automated Testing Suite:** Add unit/integration tests (e.g., Vitest + Supertest) covering `orderService.checkout` stock concurrency, `authService` lockout/`token_version` revocation, `idempotent()` replay/conflict cases, RBAC permissions, and key UI flows (`CartPage`, `CheckoutPage`, `ShopPage`).
2. **Real Transactional Email & Payment Providers:** Integrate an email transport (SMTP / Resend / SES) for verification & reset links and replace placeholder payment statuses with real payment webhooks if moving to live production commerce.
3. **Structured Logging & Monitoring:** Replace `console.log` / `console.error` calls with structured JSON logging carrying `req.requestId`.
4. **Linting / Formatting Enforcement:** Add ESLint (`eslint`) and Prettier rules alongside `tsc --noEmit` (`npm run lint`) in CI workflows.
