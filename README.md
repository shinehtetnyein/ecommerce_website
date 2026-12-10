# Vanguard Atelier — E-Commerce Platform

Full-stack TypeScript e-commerce storefront and operations console built with **React 19**, **Vite**, **Tailwind CSS v4**, **Express 5**, and **MySQL (`mysql2/promise`)**.

## Architecture

The project follows a layered full-stack architecture with shared domain types, a normalized relational MySQL database (`InnoDB`, `utf8mb4`), async repository/service separation with `AsyncLocalStorage` transaction support on the backend, and feature-sliced components on the frontend:

```text
ecommerce_website/
├── server.ts                         # Server bootstrap (MySQL init + Express + Vite/static SPA)
├── public/                           # Static images & uploaded product photography
└── src/
    ├── shared/                       # Shared domain types, RBAC permissions & constants
    ├── server/
    │   ├── app.ts                    # Express app factory, versioning & Swagger UI pipeline
    │   ├── config/                   # .env loader, MySQL config & Multer upload config
    │   ├── db/                       # MySQL pool, schema, migrations, seed, inspect & backup CLI
    │   ├── docs/                     # OpenAPI 3.1 specification
    │   ├── middleware/               # Dual JWT/session auth, RBAC, validation, idempotency, rate limits & errors
    │   ├── repositories/             # Parameterized async SQL data-access layer
    │   ├── services/                 # Business logic & transactional workflows
    │   ├── controllers/              # Unified JSON envelope controllers
    │   ├── routes/                   # Modular Express /api/v1/* routers (/api alias)
    │   └── utils/                    # JWT HMAC signer, API envelope & validation helpers
    └── client/
        ├── App.tsx                   # Router & app shell
        ├── context/StoreContext.tsx  # Client storefront state (auth, cart, wishlist, toasts)
        ├── lib/api.ts                # Fetch client & formatting helpers
        ├── components/               # Shared UI components
        ├── features/                 # Modular domain components (admin, checkout, account, product)
        └── pages/                    # Route-level pages
```

## Database Schema (MySQL)

Normalized `InnoDB` tables (`utf8mb4_unicode_ci`) with foreign key constraints and indexes:

- `users`, `user_addresses`, `auth_tokens` — Customer accounts (RBAC, status, verification, lockouts), saved addresses, and SHA-256 single-use reset/verification tokens
- `admins` — Operations console operators with granular RBAC roles (`super_admin`, `manager`, `inventory_clerk`, `support`)
- `products`, `product_variants`, `product_gallery`, `product_reviews` — Catalog items & variants (soft deletes + timestamps), gallery media, and reviews
- `cart_items`, `wishlist_items` — Guest/user-scoped shopping bag & wishlist linked to products/variants
- `orders`, `order_items` — Transactional orders with idempotency keys, promo snapshots, fulfillment/payment status, and line items
- `promo_codes`, `support_messages`, `sessions`, `idempotency_keys`, `schema_migrations` — Promo rules, soft-deleted support inquiries, persistent sessions, API `Idempotency-Key` store, and schema versioning

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure MySQL environment**
   Copy `.env.example` to `.env` and fill in your MySQL credentials:
   ```env
   PORT=3000
   SESSION_SECRET=change_this_session_secret
   JWT_SECRET=change_this_jwt_secret
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=ecommerce_website
   ```

3. **Initialize schema and seed data**
   ```bash
   npm run db:seed
   ```
   Creates the database (if missing), runs migrations, and idempotently seeds initial data.

4. **Run in development**
   ```bash
   npm run dev
   ```
   Starts the Express API and Vite dev middleware on http://localhost:3000.

5. **Available scripts**
   - `npm run dev` — Start development server with watch mode
   - `npm run build` — Build frontend assets to `dist/`
   - `npm start` — Run production Express server (`NODE_ENV=production` serves `dist/`)
   - `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)
   - `npm run db:seed` — Run MySQL migrations and idempotently seed the database
   - `npm run db:inspect` — List all MySQL tables and row counts (`npm run db:inspect -- <table>` to view rows)
   - `npm run db:backup` — Export a consistent JSON snapshot backup to `backups/`
   - `npm run db:restore -- <file>` — Transactional database restore from a JSON backup snapshot

## API Documentation & Versioning

- **Canonical Base Path:** `/api/v1/*` (`/api/*` remains aliased for backward compatibility)
- **Interactive Swagger UI:** http://localhost:3000/api/docs
- **OpenAPI 3.1 Spec JSON:** http://localhost:3000/api/v1/openapi.json

## Demo Credentials

- **Customer:** `alex@example.com` / `123456`
- **Admin Console (`/admin`):** `shine@gmail.com` / `123`
- **Promo Codes:** `STUDIO10` (10% off orders over $1,000), `WELCOME50` ($50 off orders over $500)
