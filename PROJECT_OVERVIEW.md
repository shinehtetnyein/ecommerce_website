# Project Overview — Vanguard Atelier E-Commerce Platform

## 1. Project Introduction & Purpose

**Vanguard Atelier** (workspace: `ecommerce_website`) is a full-stack TypeScript e-commerce storefront and administrative operations console specializing in curated Dell flagship laptops across four main product lines: **XPS** (Ultrabooks), **Alienware** (Gaming), **Latitude** (Business), and **Inspiron** (Everyday).

The application combines a single-page React storefront for browsing hardware, filtering inventory, managing wishlists and carts, and placing verified orders with an RBAC-protected Express + MySQL operations console (`/admin`) for order fulfillment, variant-level inventory management, customer account moderation, support message triage, and team operator administration.

---

## 2. Main Objectives & Functionality

- **Curated Hardware Storefront:** Responsive React 19 interface with category showcase cards, collection tabs (`bestseller`, `new`, `trending`, `recommended`), live debounced search overlay (`/` keyboard shortcut), quick-view product modal, image gallery with pointer-tracked zoom, technical specification tables, and verified customer reviews.
- **Persistent Cart & Wishlist (Guest + Authenticated):** MySQL-backed `cart_items` and `wishlist_items` scoped to `guest:<session.guestId>` for anonymous visitors and `user:<user.id>` for signed-in customers, automatically merging guest carts/wishlists into the customer account upon sign-in or registration (`src/server/services/authService.ts`).
- **Registered-User Checkout & Order Lifecycle:** Server-authoritative cart pricing (5% tax, `$15` standard shipping free at `$1,000+`, `$29` express shipping, promo code rules `STUDIO10` / `WELCOME50`), transactional variant stock deduction (`runInTransaction`), HTTP `Idempotency-Key` replay protection, public order tracking (`/orders/track`), and customer-initiated order cancellation for `pending` or `confirmed` orders with transactional stock restoration.
- **Dual Authentication & Role-Based Access Control (RBAC):** Supports both `HttpOnly` MySQL-backed Express session cookies (`connect.sid`) and stateless HMAC-SHA256 Bearer JWTs validated against per-account `token_version` counters for instant revocation. Admin operators authenticate separately from customers and are governed by four roles (`super_admin`, `manager`, `inventory_clerk`, `support`) and 12 granular permissions (`src/shared/permissions.ts`).
- **API Versioning, OpenAPI & Database Tooling:** Canonical `/api/v1/*` REST API (with backward-compatible `/api/*` alias), interactive Swagger UI at `/api/docs` and `/api/v1/docs`, automated startup MySQL schema migrations + idempotent seeding (`seedDatabase()`), and CLI scripts for database inspection (`npm run db:inspect`) and JSON snapshot backup/restore (`npm run db:backup`, `npm run db:restore`).

---

## 3. Technology Stack & Frameworks

### 3.1 Core Stack Summary

| Layer | Technology / Library | Version (from `package.json`) | Role in Project |
| :--- | :--- | :--- | :--- |
| **Language** | TypeScript | `^7.0.2` | Strict end-to-end static typing (`strict: true`, `tsconfig.json`) across `shared`, `server`, and `client` |
| **Runtime** | Node.js (ESM) | `"type": "module"` (tested with `v24.13.1`) | Server execution (`tsx` / `process.loadEnvFile`) |
| **Front-End UI** | React + React DOM | `^19.3.1` | Component rendering (`StrictMode`, `react-jsx`) |
| **Front-End Routing** | `react-router-dom` | `^7.18.7` | Client-side SPA routing (`BrowserRouter`, `Routes`, `ProtectedRoute`, aliases) |
| **Styling** | Tailwind CSS + `@tailwindcss/vite` | `^4.3.5` | Utility styling, `@theme` design tokens, custom `@custom-variant dark` theme selectors |
| **Animations** | `motion` (`motion/react`) | `^15.0.1` | Page transitions, category smooth content swaps, hero entrance animations (`MotionConfig reducedMotion="user"`) |
| **Icons** | `lucide-react` | `^1.88.0` | Crisp UI iconography across storefront and admin console |
| **Bundler / Dev Server** | Vite + `@vitejs/plugin-react` | `^8.4.1` / `^6.3.1` | Front-end bundling (`dist/`) and Express dev middleware (`middlewareMode: true`) |
| **Back-End Framework** | Express | `^5.3.0` | REST API routing, static assets, middleware pipeline, SPA fallback |
| **Database Driver** | `mysql2` (`mysql2/promise`) | `^3.26.1` | Pooled MySQL connections and `AsyncLocalStorage` transaction execution |
| **Session Store** | `express-session` + custom `MySQLSessionStore` | `^1.19.0` | Persistent cookie sessions stored in the MySQL `sessions` table |
| **Password Hashing** | `bcryptjs` | `^3.0.3` | Salted bcrypt password hashing (cost factor `10`) |
| **File Uploads** | `multer` | `^2.5.0` | Multipart image upload for new product creation (`public/images/img/dell`, 5 MB max) |
| **API Documentation** | `swagger-ui-express` + OpenAPI `3.1.0` | `^5.0.1` | Interactive Swagger documentation at `/api/docs` and `/api/v1/docs` |
| **TS Execution** | `tsx` | `^4.23.15` | Direct TypeScript runtime for `server.ts` and `src/server/db/*` CLI scripts |

### 3.2 Complete Package Dependencies

| Package | Section | Version | Purpose |
| :--- | :--- | :--- | :--- |
| `@tailwindcss/vite` | `dependencies` | `^4.3.5` | Tailwind CSS v4 Vite integration plugin (`vite.config.ts`) |
| `@types/bcryptjs` | `dependencies` | `^2.4.6` | TypeScript declarations for `bcryptjs` |
| `@types/express` | `dependencies` | `^5.0.6` | TypeScript declarations for Express v5 |
| `@types/express-session` | `dependencies` | `^1.19.0` | TypeScript declarations and `SessionData` module augmentation |
| `@types/multer` | `dependencies` | `^2.3.0` | TypeScript declarations for Multer `req.file` |
| `@types/node` | `dependencies` | `^26.6.11` | Node.js built-in module types (`node:crypto`, `node:fs`, `node:async_hooks`, etc.) |
| `@types/react` | `dependencies` | `^19.3.3` | TypeScript declarations for React 19 |
| `@types/react-dom` | `dependencies` | `^19.3.0` | TypeScript declarations for React DOM |
| `@vitejs/plugin-react` | `dependencies` | `^6.3.1` | Official Vite plugin for React JSX compilation & Fast Refresh |
| `bcryptjs` | `dependencies` | `^3.0.3` | Password hashing & comparison for customers (`users`) and operators (`admins`) |
| `express` | `dependencies` | `^5.3.0` | HTTP application framework (`src/server/app.ts`) |
| `express-session` | `dependencies` | `^1.19.0` | HTTP session cookie management backed by MySQL |
| `lucide-react` | `dependencies` | `^1.88.0` | SVG icon library for UI controls |
| `motion` | `dependencies` | `^15.0.1` | Declarative enter/exit transitions (`AnimatePresence`, `MotionConfig`, `motion.div`) |
| `multer` | `dependencies` | `^2.5.0` | `multipart/form-data` handler for product image uploads |
| `mysql2` | `dependencies` | `^3.26.1` | Async MySQL client with prepared/parameterized query support |
| `react` | `dependencies` | `^19.3.1` | UI component library |
| `react-dom` | `dependencies` | `^19.3.1` | Browser DOM renderer |
| `react-router-dom` | `dependencies` | `^7.18.7` | Client-side routing, search params, navigation guards |
| `swagger-ui-express` | `dependencies` | `^5.0.1` | Serves interactive OpenAPI 3.1 docs UI |
| `tailwindcss` | `dependencies` | `^4.3.5` | CSS utility & design-system engine |
| `tsx` | `dependencies` | `^4.23.15` | TypeScript runner (`npm run dev`, `npm start`, `npm run db:*`) |
| `typescript` | `dependencies` | `^7.0.2` | TypeScript compiler (`npm run lint` runs `tsc --noEmit`) |
| `vite` | `dependencies` | `^8.4.1` | Frontend build tool (`npm run build`) and dev middleware |
| `@types/swagger-ui-express` | `devDependencies` | `^4.1.8` | TypeScript declarations for `swagger-ui-express` |

---

## 4. Overall System Architecture

The system runs as a unified full-stack TypeScript web application started from [`server.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/server.ts):

1. On startup, `server.ts` invokes `seedDatabase()` ([`src/server/db/seed.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/seed.ts)), which calls `runMigrations()` ([`src/server/db/migrate.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/migrate.ts)) to create the MySQL database (if missing), apply versioned DDL migrations, and idempotently seed demo data if `products` is empty.
2. Express (`createApp()` in [`src/server/app.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/app.ts)) mounts static files (`public/`), request-ID/version context headers, URL/JSON body parsers, MySQL-backed `express-session`, OpenAPI/Swagger endpoints, and versioned API routers (`/api/v1` and `/api` alias).
3. In **development** (`NODE_ENV !== 'production'`), `server.ts` attaches Vite in `middlewareMode: true` (`appType: 'spa'`) so both Express APIs and hot-reloaded React code run on the same origin (`http://localhost:3000`). In **production**, `server.ts` serves built assets from `dist/` and falls back to `dist/index.html` for client-side routes.
4. Back-end modules follow a strict 4-tier hierarchy (**Routes -> Controllers -> Services -> Repositories**) plus cross-cutting middleware (`auth`, `validate`, `rateLimiter`, `idempotency`, `errorHandler`) sharing TypeScript contracts in [`src/shared/`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/shared/types.ts).

```mermaid
flowchart TB
    subgraph Browser["Client Browser (React 19 SPA)"]
        UI["Pages, Modals & Feature Views"]
        CTX["StoreContext & ThemeContext"]
        API_CLIENT["apiRequest Client (src/client/lib/api.ts) - Bearer JWT + Session Cookie"]
        UI --> CTX --> API_CLIENT
    end

    subgraph Server["Node.js / Express 5 Server (server.ts & app.ts)"]
        STATIC["Static Assets (public/) & Vite Dev / dist/ SPA"]
        MW["Express Pipeline (requestContext, Parsers, MySQLSessionStore, RateLimiter, Auth)"]
        DOCS["OpenAPI 3.1 JSON and Swagger UI (/api/v1/openapi.json, /api/docs)"]
        ROUTES["Versioned Routers (/api/v1/* and /api/*)"]
        GUARDS["Route Guards (requireUserApi, requirePermission, validateRequest, idempotent, uploadProductImage)"]
        CTRL["Controllers (*Controller.ts -> sendSuccess)"]
        SVC["Services (*Service.ts -> Business Logic and runInTransaction)"]
        REPO["Repositories (*Repository.ts -> Parameterized SQL)"]
        SHARED["Shared Domain Contract (src/shared/ types, constants, permissions)"]

        API_CLIENT -->|"HTTP JSON / FormData"| MW
        Browser -->|"Page Navigation"| STATIC
        MW --> DOCS
        MW --> ROUTES --> GUARDS --> CTRL --> SVC --> REPO
        SHARED -.->|"Imported by"| UI
        SHARED -.->|"Imported by"| CTRL
        SHARED -.->|"Imported by"| SVC
    end

    subgraph Storage["Persistence Layer"]
        MYSQL[("MySQL 8+ InnoDB / utf8mb4 - 17 Tables")]
        DISK[("Local Disk Uploads - public/images/img/dell/")]
    end

    REPO -->|"mysql2/promise Pool & ALS Transactions"| MYSQL
    MW -->|"Session R/W"| MYSQL
    GUARDS -->|"Multer DiskStorage"| DISK
```

---

## 5. Complete Project Directory & File Structure Summary

```text
ecommerce_website/
├── .editorconfig                         # UTF-8, LF line endings, 4-space indentation defaults
├── .env.example                          # Environment variable template (PORT, secrets, MySQL credentials)
├── .gitattributes                        # Git line-ending / language diff attributes (legacy template entries)
├── .gitignore                            # Excludes /node_modules, /dist, /backups, .env*
├── index.html                            # SPA HTML shell, dark/light meta FOUC script, Google Fonts
├── package.json                          # NPM scripts (dev, build, start, lint, db:*) and dependency manifest
├── README.md                             # Quick-start project summary
├── server.ts                             # Entry point: runs seedDatabase(), creates Express app, mounts Vite or dist/
├── tsconfig.json                         # Strict ES2022 + Bundler + React JSX TypeScript config
├── vite.config.ts                        # Vite React + Tailwind CSS v4 plugin config, outDir: dist
├── backups/                              # Runtime JSON database backup directory (gitignored)
├── public/
│   ├── favicon.ico / robots.txt
│   ├── image/                            # Static misc image asset
│   └── images/
│       └── img/dell/                     # Product photography & Multer upload destination
└── src/
    ├── shared/
    │   ├── constants.ts                  # Status arrays/labels, shipping fees, tax rate (5%), default promo codes
    │   ├── permissions.ts                # User & Admin role types + RBAC ROLE_PERMISSIONS mapping (12 permissions)
    │   └── types.ts                      # Shared domain entities, API response payloads & envelope interfaces
    ├── server/
    │   ├── app.ts                        # Express factory, proxy/parsers/session setup, Swagger UI, /api/v1 & /api mount
    │   ├── config/
    │   │   ├── env.ts                    # Env loader (process.loadEnvFile), secret fallbacks, DB_CONFIG, filesystem paths
    │   │   └── upload.ts                 # Multer diskStorage configuration (5 MB max, image/* filter)
    │   ├── db/
    │   │   ├── client.ts                 # MySQL pool, ensureDatabaseExists, query/execute helpers, runInTransaction (ALS)
    │   │   ├── schema.ts                 # Versioned SQL migrations v1 (initial schema) & v2 (RBAC, soft deletes, tokens, idempotency)
    │   │   ├── migrate.ts                # Tracks applied schema_migrations and runs pending DDL safely
    │   │   ├── seed.ts                   # Idempotent starter seed (users, admin, promos, 8 laptops, 13 variants, reviews, orders, message)
    │   │   ├── sessionStore.ts           # Custom express-session MySQL Store backed by `sessions` table
    │   │   ├── inspect.ts                # CLI inspector (`npm run db:inspect`)
    │   │   └── backup.ts                 # CLI transactional JSON snapshot backup/restore (`npm run db:backup` / `db:restore`)
    │   ├── docs/
    │   │   └── openapi.ts                # OpenAPI 3.1.0 JSON specification consumed by Swagger UI
    │   ├── middleware/
    │   │   ├── auth.ts                   # Bearer JWT & MySQL session resolution, owner context, RBAC/role guards
    │   │   ├── errorHandler.ts           # AppError, asyncHandler, centralized JSON error mapping (Multer, JSON, MySQL)
    │   │   ├── idempotency.ts            # SHA-256 request hashing & cached 2xx replay via `idempotency_keys`
    │   │   ├── rateLimiter.ts            # In-memory sliding-window limiters (global, auth attempts, sensitive actions)
    │   │   └── validate.ts               # Declarative request body/query/params schema validator
    │   ├── repositories/                 # Parameterized MySQL SQL queries (9 repositories)
    │   ├── services/                     # Business logic, validation, & transactional orchestration (8 services)
    │   ├── controllers/                  # Request parsing, session updates & unified `sendSuccess` calls (8 controllers)
    │   ├── routes/                       # Modular Express routers (`index.ts` + 8 module routers)
    │   └── utils/
    │       ├── apiResponse.ts            # X-Request-Id, X-API-Version, `sendSuccess`, `buildErrorEnvelope`
    │       ├── helpers.ts                # `resolveImageUrl`, `slugify`, `isValidEmail`, `normalizePageParams`, `buildPaginationMeta`, `paginate`
    │       ├── jwt.ts                    # Native Node crypto HMAC-SHA256 HS256 JWT sign & verify
    │       └── validation.ts             # `parseIntParam`, `parseDeliveryMethod`, `asTrimmedString`
    └── client/
        ├── main.tsx                      # React 19 createRoot entry point
        ├── index.css                     # Tailwind CSS v4 imports, CSS design variables, native <dialog> top-layer CSS
        ├── types.ts                      # Re-exports shared domain & permission types for client usage
        ├── App.tsx                       # AppShell router, route guards, legacy aliases, PageTransition wrappers
        ├── context/
        │   ├── StoreContext.tsx          # Storefront user auth, cart, wishlist, UI modals & toast state
        │   └── ThemeContext.tsx          # Light / Dark / System theme state & <meta name="color-scheme"> sync
        ├── hooks/                        # `useDebounce`, `useDocumentTitle`, `useIntersectionObserver`
        ├── lib/                          # `api.ts` (Fetch client + JWT storage + formatters), `validation.ts`
        ├── components/                   # Storefront layout, navigation, cards, cart drawer, search & `ui/` primitives
        ├── features/                     # Feature modules grouped by `account/`, `admin/` (incl. `modals/`), `checkout/`, `product/`
        └── pages/                        # 13 route-level React pages (Storefront + `/admin`)
```

---

## 6. Main Features & Modules

| Module | Key Capabilities | Primary Source Files |
| :--- | :--- | :--- |
| **Catalog & Discovery** | Server-side search (`q`), facet filters (category, brand, price, rating, stock), 7 sort orders, collection tabs, Dual Paged / Infinite Scroll, keyboard Search overlay (`/`) | `ShopPage.tsx`, `HomePage.tsx`, `SearchOverlay.tsx`, `productRoutes.ts`, `productService.ts`, `productRepository.ts` |
| **Product Detail & Reviews** | Multi-angle zoomable image gallery, color variant selector with live per-finish stock, structured hardware specs, Schema.org JSON-LD, paginated/sortable/filterable customer reviews inside MySQL transactions | `ProductDetailPage.tsx`, `ProductGallery.tsx`, `ProductSpecs.tsx`, `ProductReviewsSection.tsx` |
| **Cart & Promos** | Guest/user bag in MySQL, non-intrusive Add-to-Bag (toast feedback without forced drawer open), right-panel `CartDrawer`, promo validation (`STUDIO10`, `WELCOME50`), server-computed shipping (`$15` / `$29` / free over `$1,000`) and 5% tax | `CartDrawer.tsx`, `CartPage.tsx`, `StoreContext.tsx`, `cartRoutes.ts`, `cartService.ts`, `cartRepository.ts` |
| **Wishlist** | Toggle save/remove heart button on cards/quick-view/detail pages; merges anonymous guest favorites on login/registration | `WishlistButton.tsx`, `wishlistRoutes.ts`, `wishlistService.ts`, `wishlistRepository.ts` |
| **Checkout & Orders** | 5-step guided checkout restricted to registered users (`ProtectedRoute` + `requireUserApi`), saved address autofill, `Idempotency-Key` protection, transactional stock decrement, public order tracking (`/orders/track`), self-service order cancellation | `CheckoutPage.tsx`, `TrackOrderPage.tsx`, `ConfirmationView.tsx`, `orderRoutes.ts`, `orderService.ts`, `orderRepository.ts` |
| **Customer Account & Auth** | Login/registration, brute-force lockouts (5 attempts -> 5 min), email verification & password reset token flows, saved address book, password rotation with `token_version` bump, `"Sign Out All Devices"` (`logout-all`) | `AccountPage.tsx`, `GuestAccountView.tsx`, `ResetPasswordPage.tsx`, `VerifyEmailPage.tsx`, `authRoutes.ts`, `accountRoutes.ts` |
| **Support Inquiries** | Contact form with client/server validation stored in `support_messages` (optional authenticated `user_id` attribution) | `ContactPage.tsx`, `contactRoutes.ts`, `contactService.ts`, `messageRepository.ts` |
| **Admin Operations Console** | Separate `/admin` login & dashboard, 7-day revenue chart, KPI cards, order & payment status management, product + color variant creation/editing/image upload/soft-delete/restore, customer suspension/archival/restore, support inbox moderation, RBAC operator management | `AdminPage.tsx`, `features/admin/*`, `adminRoutes.ts`, `adminController.ts`, `adminService.ts` |

---

## 7. Third-Party Integrations & Unimplemented Capabilities

### External Runtime Assets
- **Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`):** Loaded in [`index.html`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/index.html) for `DM Sans`, `Plus Jakarta Sans`, and `JetBrains Mono`. No other external SaaS APIs, analytics trackers, or CDNs are called at runtime.

### Capabilities Checked & Confirmed Not Implemented in Source
For clarity, the following features do **not** exist in the current codebase:
- **Email / SMTP Provider:** Registration verification and password-reset flows generate SHA-256 hashed single-use tokens in `auth_tokens` and expose development preview URLs/tokens directly in HTTP responses when `NODE_ENV !== 'production'`, rather than sending emails.
- **Live Payment Gateway:** Payment methods (`Cash On Delivery`, `Bank Transfer`, `Card Verification`) record initial `payment_status` states (`pay_on_delivery`, `awaiting_transfer`, `pending_verification`) for backend/admin verification; there is no Stripe, PayPal, or card-processing integration.
- **Multi-Language / i18n:** UI copy, `<html lang="en">`, currency formatting (`USD`), and date formatting (`en-US`) are English-only with no localization framework.
- **Background Queues / Cron Jobs:** All API operations execute synchronously during HTTP requests; expired sessions, tokens, idempotency records, and rate-limit buckets have no scheduled cleanup worker.
- **Automated Test Suite:** `package.json` contains no test runner scripts or unit/integration/E2E test files (`lint` performs TypeScript type checking via `tsc --noEmit`).
