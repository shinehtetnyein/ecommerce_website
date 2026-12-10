# Front-End Documentation — Vanguard Atelier

## 1. Front-End Technology Stack & Libraries

| Technology | Version (`package.json`) | Usage in Front-End |
| :--- | :--- | :--- |
| **React & React DOM** | `^19.3.1` | Component rendering with `StrictMode` (`src/client/main.tsx`) |
| **TypeScript** | `^7.0.2` | Strict type safety (`noEmit`), sharing contracts from `src/shared/*` via `src/client/types.ts` |
| **React Router (`react-router-dom`)** | `^7.18.7` | `BrowserRouter`, route definitions, URL query state (`useSearchParams`), `ProtectedRoute` guards |
| **Tailwind CSS & `@tailwindcss/vite`** | `^4.3.5` | Utility classes, `@theme` design tokens, `@custom-variant dark` selector in `src/client/index.css` |
| **Motion (`motion/react`)** | `^15.0.1` | Route transitions (`PageTransition`), smooth content swaps (`SmoothContent`), hero reveal animations, global `MotionConfig reducedMotion="user"` |
| **Lucide React** | `^1.88.0` | Icon set across navigation, product actions, checkout steps, forms, and admin tables |
| **Vite** | `^8.4.1` | Development HMR middleware (`server.ts`) and production bundle output to `dist/` |

---

## 2. Front-End Folder & File Structure

```text
├── index.html                                    # Entry HTML, theme FOUC prevention script, Google Fonts links
└── src/client/
    ├── main.tsx                                  # React root mount (#root)
    ├── index.css                                 # Tailwind v4 setup, theme variables, native <dialog> transitions
    ├── types.ts                                  # Re-exports shared types & permissions for client components
    ├── App.tsx                                   # Provider tree, AppShell, route table & page transition logic
    ├── context/
    │   ├── StoreContext.tsx                      # Auth, cart, wishlist, modal/drawer, recent views & toast state
    │   └── ThemeContext.tsx                      # System / Light / Dark preference & cross-tab localStorage sync
    ├── hooks/
    │   ├── useDebounce.ts                        # Generic debounced value hook (default 300ms)
    │   ├── useDocumentTitle.ts                   # Sets `document.title` as "<Title> | Vanguard Atelier"
    │   └── useIntersectionObserver.ts            # Triggers callback when sentinel element intersects viewport
    ├── lib/
    │   ├── api.ts                                # `apiRequest`, JWT storage helpers, `ApiClientError`, formatters
    │   └── validation.ts                         # Email/phone/postal regexes, focus helper, IME composition guard
    ├── components/
    │   ├── CartDrawer.tsx                        # Right-side native <dialog> bag drawer
    │   ├── CartItem.tsx                          # Cart line item with qty selector & Remove ConfirmDialog
    │   ├── CategoryCard.tsx                      # Storefront category showcase card
    │   ├── Footer.tsx                            # Storefront footer with category, customer care & `/admin` links
    │   ├── HeroBanner.tsx                        # Animated homepage hero section
    │   ├── Navbar.tsx                            # Sticky header with categories menu, search, theme, wishlist & bag triggers
    │   ├── PageTransition.tsx                    # `AnimatePresence mode="wait"` wrapper freezing old route location on exit
    │   ├── ProductCard.tsx                       # Catalog card with quick-add, wishlist toggle & quick-view trigger
    │   ├── ProductCarousel.tsx                   # Horizontal snap-scroll carousel for recommended/recent items
    │   ├── ProductFilters.tsx                    # Filter sidebar / mobile drawer controls (category, brand, price, rating, stock)
    │   ├── ProductGallery.tsx                    # Multi-angle viewer with hover-follow zoom & thumbnail strip
    │   ├── ProductGrid.tsx                       # Responsive 2 / 3 / 4 column product grid
    │   ├── ProtectedRoute.tsx                    # Client auth/role route guard rendering Sign-In or Access Restricted prompts
    │   ├── QuantitySelector.tsx                  # Accessible `-` / `+` numeric stepper with `aria-live="polite"`
    │   ├── QuickViewModal.tsx                    # Modal preview with finish selector, qty, wishlist & Add to Bag
    │   ├── SearchOverlay.tsx                     # Modal search dialog with debounced API search, recent history & infinite load
    │   ├── SmoothContent.tsx                     # Reusable slide-fade `AnimatePresence` + `aria-busy` dim wrapper
    │   ├── States.tsx                            # Skeletons (`LoadingSkeleton`, `ProductDetailSkeleton`, `OrderListSkeleton`, `TableSkeleton`, `AdminShellSkeleton`), `EmptyState`, `ErrorState`, `CheckoutSteps`, `OrderSummary`, `OrderCard`
    │   ├── WishlistButton.tsx                    # Heart button bound to `StoreContext.toggleWishlist`
    │   └── ui/
    │       ├── Badge.tsx                         # Reusable pill badge component (`neutral`, `accent`, `success`, `warning`, `danger`)
    │       ├── Button.tsx                        # Reusable button with variants, sizes & loading spinner
    │       ├── ConfirmDialog.tsx                 # Modal confirmation prompt wrapping `Dialog`
    │       ├── Dialog.tsx                        # Native HTML `<dialog>` top-layer modal/drawer with entry/exit animation detection
    │       ├── ErrorBoundary.tsx                 # React class error boundary catching render exceptions
    │       ├── FormField.tsx                     # Accessible label, required star, hint, error binding + `TextInput`, `SelectInput`, `TextArea`
    │       ├── Pagination.tsx                    # Page number + ellipsis navigation control
    │       ├── ThemeToggle.tsx                   # Header icon toggle (`ThemeToggle`) & 3-way selector (`ThemeSelector`)
    │       └── ToastViewport.tsx                 # Bottom-right floating toast stack with hover/focus pause
    ├── features/
    │   ├── account/
    │   │   ├── AddressesTab.tsx                  # Saved shipping address grid + create form
    │   │   ├── GuestAccountView.tsx              # Sign In / Create Account tabs + guest wishlist & session orders
    │   │   ├── OrdersTab.tsx                     # Customer order history search, status filter, sort & pagination
    │   │   ├── ProfileTab.tsx                    # Name/email/phone profile form + `ThemeSelector`
    │   │   └── SecurityTab.tsx                   # Change password form + "Sign Out All Devices" button
    │   ├── admin/
    │   │   ├── types.ts                          # Form state types (`AdminTab`, `INITIAL_NEW_PRODUCT`, etc.)
    │   │   ├── AdminLoginView.tsx                # Operator sign-in screen (`/admin` when unauthenticated)
    │   │   ├── AdminSidebar.tsx                  # RBAC-filtered desktop sidebar & mobile drawer navigation
    │   │   ├── OverviewTab.tsx                   # 4 KPI cards, 7-day revenue bar chart & recent orders table
    │   │   ├── OrdersTab.tsx                     # Fulfillment/payment filterable orders table with status dropdowns
    │   │   ├── ProductsTab.tsx                   # Variant SKU inventory table, stock filters, edit/archive/restore actions
    │   │   ├── CustomersTab.tsx                  # Customer directory with lifetime spend, suspend/activate & archive/restore
    │   │   ├── MessagesTab.tsx                   # Support inbox cards with search, sort & dismiss
    │   │   ├── SettingsTab.tsx                   # Operator profile update, team RBAC management & console theme selector
    │   │   └── modals/
    │   │       ├── AddProductModal.tsx           # New product + image upload modal (`FormData`)
    │   │       ├── AddVariantModal.tsx           # Add color variant modal for existing product
    │   │       └── EditVariantModal.tsx          # Edit product + variant SKU modal
    │   ├── checkout/
    │   │   ├── CustomerStep.tsx                  # Step 1: Name, email & phone validation
    │   │   ├── ShippingStep.tsx                  # Step 2: Saved address picker & shipping street/city/region/postal fields
    │   │   ├── DeliveryStep.tsx                  # Step 3: Standard/Express/Pickup radio options & promo code input
    │   │   ├── PaymentStep.tsx                   # Step 4: COD / Bank Transfer / Card Verification selection & submit
    │   │   └── ConfirmationView.tsx              # Step 5: Order confirmation summary & tracking link
    │   └── product/
    │       ├── ProductReviewsSection.tsx         # Review submission form + filtered/sorted infinite-load review list
    │       └── ProductSpecs.tsx                  # Hardware specification `<dl>` readout
    └── pages/
        ├── AboutPage.tsx                         # `/about` company & fulfillment value proposition
        ├── AccountPage.tsx                       # `/account`, `/account/profile`, `/account/addresses`, `/account/security`
        ├── AdminPage.tsx                         # `/admin` & `/admin/*` full operations console controller page
        ├── CartPage.tsx                          # `/cart` full shopping bag, delivery estimator & promo code UI
        ├── CheckoutPage.tsx                      # `/checkout` protected 5-step checkout flow
        ├── ContactPage.tsx                       # `/contact` customer support inquiry form
        ├── HomePage.tsx                          # `/` hero, categories, tabbed featured systems & promo banner
        ├── NotFoundPage.tsx                      # `*` 404 fallback page
        ├── ProductDetailPage.tsx                 # `/product/:id` product showcase, specs, reviews & carousels
        ├── ResetPasswordPage.tsx                 # `/reset-password` forgot-password request & reset token form
        ├── ShopPage.tsx                          # `/shop` filterable catalog with paged and infinite browse modes
        ├── TrackOrderPage.tsx                    # `/orders/track` public order lookup by code & email
        └── VerifyEmailPage.tsx                   # `/verify-email` auto-verifying query token or manual token form
```

---

## 3. Application Architecture & Component Structure

The root entry point in [`src/client/main.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/main.tsx) renders `<App />` inside `<StrictMode>`.

[`src/client/App.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/App.tsx) establishes a four-layer provider shell around `<AppShell />`:
1. **`ErrorBoundary`** — Catches unexpected React rendering failures and shows a recovery UI.
2. **`ThemeProvider`** — Manages light/dark/system color scheme state before layout renders.
3. **`MotionConfig reducedMotion="user"`** — Honors the operating system's `prefers-reduced-motion` accessibility setting globally across all `motion/react` animations.
4. **`BrowserRouter`** — Provides client-side navigation context.
5. **`StoreProvider`** — Hydrates initial customer auth (`GET /api/auth/me`), shopping cart (`GET /api/cart`), wishlist (`GET /api/wishlist`), and toast notifications.

Inside `<AppShell />`, routes branch cleanly based on `isAdminRoute = location.pathname.startsWith('/admin')`:
- **Admin shell (`/admin` & `/admin/*`):** Renders `<AdminPage />` standalone without storefront `Navbar`, `Footer`, `CartDrawer`, `SearchOverlay`, or `QuickViewModal` (while sharing `ThemeProvider`, `StoreContext` toasts, and outer `PageTransition`).
- **Storefront shell (all other routes):** Renders a skip-to-content accessibility link (`#main-content`), sticky `<Navbar />`, animated `<main id="main-content">` route container, `<Footer />`, and global overlay portals (`SearchOverlay`, `CartDrawer`, `QuickViewModal`).

---

## 4. Navigation & Routing Configuration

### 4.1 Route Table (`src/client/App.tsx`)

| Path | Component / Redirect | Protection | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `<HomePage />` | Public | Landing storefront showcase |
| `/shop` | `<ShopPage />` | Public | Full filterable product catalog |
| `/product/:id` | `<ProductDetailPage />` | Public | Individual laptop detail, gallery, specs & reviews |
| `/cart` | `<CartPage />` | Public | Shopping bag, promo code & shipping estimator |
| `/checkout` | `<CheckoutPage />` | `ProtectedRoute` (authenticated `User`) | 5-step registered-user checkout |
| `/account` | `<AccountPage />` | Public (renders `GuestAccountView` when logged out) | Login/Register or Orders/Wishlist/Addresses/Profile/Security dashboard |
| `/account/profile` | `<AccountPage defaultTab="profile" />` | `ProtectedRoute` | Direct link to Profile tab |
| `/account/addresses` | `<AccountPage defaultTab="addresses" />` | `ProtectedRoute` | Direct link to Saved Addresses tab |
| `/account/security` | `<AccountPage defaultTab="security" />` | `ProtectedRoute` | Direct link to Password & Sessions tab |
| `/reset-password` | `<ResetPasswordPage />` | Public | Password reset request & confirmation |
| `/verify-email` | `<VerifyEmailPage />` | Public | Email ownership verification |
| `/wishlist` | `<Navigate to="/account?tab=wishlist" replace />` | Public redirect | Redirects wishlist links into Account Wishlist tab |
| `/orders/track` | `<TrackOrderPage />` | Public | Order status & payment lookup by order ID and email |
| `/about` | `<AboutPage />` | Public | Storefront architecture & guarantees overview |
| `/contact` | `<ContactPage />` | Public | Support inquiry submission form |
| `/admin`, `/admin/*` | `<AdminPage />` | Separate Admin auth (`AdminLoginView` / `/api/admin/me`) | Operations Admin Console |
| `/ecommerce` | `<HomePage />` | Public alias | Legacy storefront root alias |
| `/ecommerce/{shop,cart,checkout,login,register,profile,contact}` | `<Navigate to="..." replace />` | Redirects | Legacy storefront route aliases (`login`/`register`/`profile` map to `/account`) |
| `*` | `<NotFoundPage />` | Public | 404 fallback page |

### 4.2 Smooth Page Transitions & Shop Scope Stability

Implemented across [`src/client/components/PageTransition.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/components/PageTransition.tsx), [`src/client/components/SmoothContent.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/components/SmoothContent.tsx), and [`src/client/App.tsx`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/client/App.tsx):

- **Top-level shell switch:** Outer `<PageTransition transitionKey={isAdminRoute ? 'admin' : 'storefront'} slide={false}>` cross-fades cleanly between storefront and admin UI.
- **Inner storefront transitions:** Inner `<PageTransition transitionKey={routeTransitionKey} onExitComplete={handleExitComplete}>` wraps `<Routes>` in `AnimatePresence mode="wait"`.
- **Location Freezing on Exit (`TransitionFrame`):** `PageTransition` freezes `UNSAFE_LocationContext` (`location`, `navigationType`) in a ref when `isPresent` becomes `false`, preventing the exiting screen from flashing the incoming page's route before its exit animation finishes.
- **Timing & Curves:** Derived from `getSlideFadeMotionProps` (`SmoothContent.tsx`): enter duration `280ms` (with subtle `10px -> 0` vertical slide and opacity `0 -> 1`, cubic-bezier `[0.16, 1, 0.3, 1]`), exit duration `160ms` (`0 -> -8px`, `[0.4, 0, 1, 1]`). Under `prefers-reduced-motion: reduce`, slide offsets are disabled and fades shorten to `120ms` / `80ms`.
- **Smart `/shop` Keying (`shopScopeRef`):** `getCanonicalPath` maps aliases like `/ecommerce/shop` -> `/shop` to avoid redundant transitions, while explicit navigation (`navigationType !== 'REPLACE'`) to `/shop?category=...` or `/shop?collection=...` keys by category/collection scope (`shopScopeRef`), whereas internal `REPLACE` URL query updates inside `ShopPage` (typing search, adjusting price bounds, paging) do **not** unmount `ShopPage`.

---

## 5. Page-by-Page Documentation

### 5.1 `HomePage` (`src/client/pages/HomePage.tsx`)
- **Purpose:** Storefront entry point highlighting flagship hardware lines, collections, and promotional incentives.
- **Main Functionality:** Renders `HeroBanner`, a 4-card static `FEATURED_CATEGORIES` grid (`CategoryCard` links to `/shop?category=...`), a WAI-ARIA `tablist` (`Best Sellers`, `New Arrivals`, `Trending`, `Recommended`) with arrow/Home/End keyboard navigation, `SmoothContent` transitions around `ProductGrid`, and the `STUDIO10` promo banner.
- **Data Sources & APIs:** `GET /api/products?collection=<tab>&limit=6` with `AbortController` cancellation on tab switches. Only shows `LoadingSkeleton` before initial hydration (`!hasLoaded && loading`), keeping prior cards gently dimmed (`busy={loading}`) while fetching subsequent tabs so content transitions smoothly via `SmoothContent`.

### 5.2 `ShopPage` (`src/client/pages/ShopPage.tsx`)
- **Purpose:** Complete searchable, filterable hardware catalog.
- **Main Functionality:** Synchronizes query string parameters (`category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `inStock`, `collection`, `q`, `sort`, `page`), debounces text search (`300ms`) and price inputs (`350ms`), supports two browse modes (**Pages** using `Pagination` vs. **Infinite** using `IntersectionObserver` + **"Load More Models"** button appending deduplicated `infiniteItems`), and opens a left-edge mobile filter drawer (`Dialog variant="drawer-left"`).
- **Important Interaction Fix:** Notice `fetchPage = browseMode === 'infinite' ? 1 : page` is used carefully so clicking **"Load More Models"** updates `page` cleanly without aborting and overwriting `infiniteItems` (`fetchProducts` uses `fetchPage`, and in `infinite` mode `loadMoreInfinite` appends deduplicated items up to `totalPages` using `loadMoreAbortRef`).

### 5.3 `ProductDetailPage` (`src/client/pages/ProductDetailPage.tsx`)
- **Purpose:** In-depth showcase, variant stock selection, purchase CTAs, technical specs, and verified customer reviews for a single product (`/product/:id`).
- **Main Functionality:** Injects Schema.org `Product` JSON-LD metadata; tracks recently viewed product IDs in `sessionStorage` (`va_recently_viewed`, max 6); handles variant finish switches (`selectedColor`), quantity clamping against variant `stock_qty`, **Add to Bag** (non-blocking ref guard without opening drawer), and **Buy Now** (adds to bag then routes authenticated users to `/checkout`, or prompts guests to `/account`). Also orchestrates `ProductReviewsSection`, `Related` (`ProductGrid`), `Recommended Systems`, and `Recently Viewed` carousels.
- **Data Sources & APIs:** `GET /api/products/:id`, `GET /api/products/:id/reviews`, `POST /api/products/:id/reviews`, `GET /api/products?limit=24` (to hydrate `Recently Viewed` items), plus `StoreContext.addToCart`.

### 5.4 `CartPage` (`src/client/pages/CartPage.tsx`)
- **Purpose:** Full-page shopping bag review with shipping estimation and promo code validation.
- **Main Functionality:** Displays `CartItem` rows (quantity selector + removal confirmation), radio shipping options (`standard`, `express`, `pickup`), promo code application (`STUDIO10` / `WELCOME50`), itemized cost breakdown (`subtotal`, `productSavings`, `discountAmount`, `shippingCost`, `taxAmount` at 5%, `totalAmount`), and checkout CTA gated to authenticated users (guests see **"Sign In to Checkout"** linking to `/account`).
- **Data Sources & APIs:** `StoreContext.cart`, `refreshCart(deliveryMethod, promoCode)`, `updateCartQty`, `removeCartItem`.

### 5.5 `CheckoutPage` (`src/client/pages/CheckoutPage.tsx`)
- **Purpose:** Registered-user 5-step purchase workflow (`/checkout`, wrapped in `<ProtectedRoute>`).
- **Main Functionality:** Manages form state pre-filled from `user` (`name`, `email`, `phone`, and default `SavedAddress`) and generates a mount-scoped `idempotencyKey` (`chk_<ts>_<rand>`). Steps:
  1. `CustomerStep`: Name, email, phone validation.
  2. `ShippingStep`: Saved address selector + street, city, region, postal code validation.
  3. `DeliveryStep`: Delivery method selector + optional promo code application calling `refreshCart`.
  4. `PaymentStep`: `Cash On Delivery`, `Bank Transfer`, or `Card Verification` selection + order submission (`POST /api/orders/checkout`).
  5. `ConfirmationView`: Final receipt summary, bank/card instructions, and pre-filled tracking link (`/orders/track?orderId=...&email=...`).

### 5.6 `AccountPage` (`src/client/pages/AccountPage.tsx`)
- **Purpose:** Customer portal (`/account`, plus tab shortcuts `/account/profile`, `/account/addresses`, `/account/security`).
- **Main Functionality:**
  - **When unauthenticated:** Renders `GuestAccountView` with **Sign In** / **Create Account** tabs (login inputs initialized with seeded demo customer credentials in source), guest wishlist (`wishlistProducts`), and any session-scoped orders (`orders`) with cancellation dialog.
  - **When authenticated:** Shows account header (`VIP` badge if `user.role === 'vip'`, email verification status badge, `Verify Email Now` / `Send Verification Link` dev helper banner if unverified), and a 5-tab interface (`OrdersTab`, `Wishlist`, `AddressesTab`, `ProfileTab`, `SecurityTab`).
- **Data Sources & APIs:** `/api/auth/{login,register,resend-verification,logout-all}`, `/api/orders` + `/api/orders/:orderId/cancel`, `/api/account/{profile,password,addresses,addresses/:id}`.

### 5.7 `AdminPage` (`src/client/pages/AdminPage.tsx`)
- **Purpose:** Standalone operations management console (`/admin`).
- **Main Functionality:**
  - Checks admin session on mount via `GET /api/admin/me`; shows `AdminShellSkeleton`, `ErrorState`, or `AdminLoginView` (initialized with seeded demo operator credentials in source) until authenticated.
  - On authentication, fetches permitted datasets in parallel (`dashboard`, `orders`, `products`, `customers`, `messages`, `accounts`) based on `hasPermission(admin.permissions, ...)`.
  - Renders `AdminSidebar`, sticky tab header with quick-action buttons (**Add Variant**, **New Product** when `products:write`), active tab (`OverviewTab`, `OrdersTab`, `ProductsTab`, `CustomersTab`, `MessagesTab`, `SettingsTab`), CRUD modals (`AddProductModal`, `AddVariantModal`, `EditVariantModal`), and destructive-action `ConfirmDialog` prompts.

### 5.8 Remaining Pages
- **`TrackOrderPage` (`/orders/track`):** Reads optional `orderId` & `email` query params (defaults to `ORD-1003` / `alex@example.com` in inputs), validates format, and fetches `GET /api/orders/track?orderId=...&email=...` rendering `OrderCard`.
- **`ResetPasswordPage` (`/reset-password`):** Dual-mode form: if URL `?token=` is absent, submits `POST /api/auth/forgot-password` (displaying dev preview link/auto-filling token when returned); once a token is present, submits `POST /api/auth/reset-password`.
- **`VerifyEmailPage` (`/verify-email`):** Automatically executes `POST /api/auth/verify-email` if `?token=` is present on mount, or provides a manual token paste form, then calls `refreshAuth()`.
- **`ContactPage` (`/contact`):** Validates name, email, subject, and message (`>= 10` chars on UI) and posts to `POST /api/contact`, showing confirmation feedback.
- **`AboutPage` (`/about`):** Static editorial page describing Vanguard Atelier architecture & guarantees with CTA links to `/shop` and `/contact`.
- **`NotFoundPage` (`*`):** Static Error 404 screen with navigation back to `/` and `/shop`.

---

## 6. Layouts, Reusable Components & UI Primitives

### 6.1 Native Top-Layer Dialog System (`src/client/components/ui/Dialog.tsx` & `index.css`)
- Uses native HTML `<dialog>` rendered via `.showModal()` for automatic focus trapping, Esc cancellation, and top-layer backdrop stacking without z-index conflicts.
- Supports three layout variants: `'center'`, `'drawer-right'` (used by `CartDrawer` at `w-[90vw] max-w-md` on right edge), and `'drawer-left'` (used by `ShopPage` mobile filters and `AdminSidebar` mobile navigation).
- Implements progressive CSS top-layer exit transitions (`transition-behavior: allow-discrete` + `@starting-style` + `::backdrop` blur) with a feature-detection fallback (`supportsTopLayerExit()` using `data-closing` attribute + `getAnimations({ subtree: true })`) for browsers without `allow-discrete` support, and polyfills light-dismiss (`closedby="any"`) pointer-outside closing when native `closedBy` is unsupported.

### 6.2 Shared Storefront & Form Components
- **`ProductCard` & `QuickViewModal`:** Use `useRef(false)` (`addingRef`) rather than React loading state on the quick **Add** action so clicking **Add** does not flicker or swap button labels during requests, while preventing double-click bursts. Passing `openDrawer = false` to `addToCart` ensures adding an item shows a toast (`"Added to bag"`) and updates the header badge without forcefully opening `CartDrawer`.
- **`FormField` (`src/client/components/ui/FormField.tsx`):** Generates deterministic `useId()` IDs and binds `aria-invalid` and `aria-describedby` (combining hint and error IDs) via render props (`children(controlProps)`), paired with `TextInput`, `SelectInput`, and `TextArea`.
- **`ConfirmDialog` (`src/client/components/ui/ConfirmDialog.tsx`):** Uses `closedby="closerequest"` (preventing accidental outside-click dismissal during confirmation) and focuses the Cancel button by default (`autoFocus`).
- **`Pagination` (`src/client/components/ui/Pagination.tsx`):** Displays `X–Y of Z <itemLabel>` and page buttons with smart ellipsis collapsing when `totalPages > 7`.

---

## 7. State Management & Data Communication

### 7.1 `StoreContext` (`src/client/context/StoreContext.tsx`)
Holds centralized storefront runtime state:
- **State:** `user`, `authLoading`, `cart` (`CartSummary`), `wishlistIds`, `wishlistProducts`, `isCartOpen`, `isSearchOpen`, `quickViewProduct`, `recentlyViewedIds`, and `toasts` (max 4 visible notifications with auto-dismiss at `3800ms`, pause on hover/focus, and `2400ms` resume timeout).
- **Keyboard Shortcuts:** Registers global `/` `keydown` listener (ignored when focused inside `<input>`, `<textarea>`, or `<select>`) to open `SearchOverlay`.
- **Browser Storage Usage:**
  - `localStorage`: `va_user_token` (Customer Bearer JWT), `va_admin_token` (Admin Bearer JWT in `api.ts`), `color-scheme` (Theme override).
  - `sessionStorage`: `va_recently_viewed` (up to 6 product IDs), `va_recent_searches` (up to 5 search terms).

### 7.2 API Client (`src/client/lib/api.ts`)
- **`normalizeApiUrl(url)`:** Transparently rewrites `/api/*` requests (except `/api/v1/*`, `/api/docs`, `/api/openapi.json`) to `/api/v1/*`.
- **Token Selection & Headers:** Automatically injects `Authorization: Bearer <token>` using `getAdminToken()` for `/api/v1/admin*` requests and `getAuthToken()` otherwise, sets `Content-Type: application/json` (omitted for `FormData` uploads), and sends `credentials: 'same-origin'` so `express-session` cookies also accompany requests.
- **Auto-Recovery & Error Handling:** Unwraps `payload.data` from `ApiSuccessEnvelope<T>`; on `401` with error code `INVALID_TOKEN` or `TOKEN_REVOKED`, automatically clears the stale token from `localStorage` before throwing `ApiClientError(message, status, code, details)`.

---

## 8. Authentication, Validation, Accessibility & Theming

### 8.1 Client Validation (`src/client/lib/validation.ts`)
- Patterns: `EMAIL_REGEX` (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), `PHONE_REGEX` (`/^[+()0-9\s-]{7,20}$/`), `POSTAL_CODE_REGEX` (`/^[A-Za-z0-9\s-]{3,12}$/`).
- UX Helpers: `focusFirstInvalidControl(formEl)` focuses the first element matching `[aria-invalid="true"], :invalid` after validation fails; `isImeComposingEvent(e)` prevents premature search submission during IME CJK composition.
- All interactive forms use `<form noValidate>` so custom inline accessible errors render consistently with matching `aria-invalid="true"` borders styled in `src/client/index.css`.

### 8.2 Theme Configuration (`ThemeContext.tsx`, `index.html`, `index.css`)
- **Three-way Preference:** `'system' | 'light' | 'dark'`. Stored in `localStorage` (`'color-scheme'`) only when overridden; `'system'` removes the key.
- **FOUC Prevention:** An inline `<script>` in `index.html` reads `localStorage.getItem('color-scheme')` synchronously before paint and updates `<meta name="color-scheme">`.
- **Tailwind CSS v4 Integration:** `index.css` declares custom variant `@custom-variant dark` matching both explicit `meta[name="color-scheme"][content="dark"]` and OS `@media (prefers-color-scheme: dark)` when `content="light dark"`. CSS custom properties (`--bg-page`, `--bg-surface`, `--bg-subtle`, `--bg-muted`, `--text-main`, `--text-muted`, `--border-subtle`, `--border-strong`, `--brand-solid`, `--accent-solid`, `--accent-text`, `--danger-*`, `--success-*`) respond dynamically without needing `.dark` class mutations on `<html>`.
- **Multi-Tab Sync:** Listens to `window.addEventListener('storage', ...)` so theme toggles sync across open browser tabs.

### 8.3 Accessibility & Multi-Language Status
- **Accessibility:** Includes skip-to-content link, landmark regions (`<header>`, `<nav aria-label="...">`, `<main>`, `<footer>`), visually-hidden form labels/table captions/live status regions (`ToastViewport`, `QuantitySelector`, `ShopPage`), and `MotionConfig reducedMotion="user"` + CSS `@media (prefers-reduced-motion: reduce)` overrides.
- **Multi-Language (i18n):** Not implemented in the current codebase (`<html lang="en">`, English labels, `USD` currency, `en-US` dates).
