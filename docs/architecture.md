# Vanguard Atelier — System Architecture

## Monorepo Overview

The project is structured as a TypeScript npm workspaces monorepo with cleanly separated `frontend/`, `backend/`, and `docs/` packages:

```text
ecommerce_website/
├── frontend/          # React 19 + Vite 8 + Tailwind CSS 4 + Redux Toolkit + TanStack Query + Axios + Zod
├── backend/           # Express 5 + Prisma 6 (MySQL/TiDB) + modular domain architecture + Vitest
├── docs/              # Architecture, database design, API docs, and development guide
├── scripts/           # Monorepo development launcher
├── render.yaml        # Render backend deployment blueprint
├── vercel.json        # Vercel frontend build & /api/* proxy rewrite config
└── package.json       # npm workspaces root scripts
```

## Frontend Architecture (`frontend/src/`)

- **`app/`**: Application shell (`App.tsx`), centralized route definitions (`router.tsx`), Redux Toolkit store (`store.ts`), composed providers (`providers/AppProviders.tsx`, `ThemeProvider.tsx`, `QueryProvider.tsx`), and design tokens (`theme/{palette,typography,components,index}.ts`).
- **`services/`**:
  - `services/api/axiosInstance.ts`: Shared Axios instance with request/response interceptors (path normalization `/api/* -> /api/v1/*`, automatic customer/admin Bearer JWT injection, envelope unwrapping, error normalization to `ApiClientError`, and abort handling).
  - `services/api/apiEndpoints.ts`: Single source of truth for REST endpoints.
  - `services/storage/`: LocalStorage JWT token store and SessionStorage recently-viewed store.
- **`components/`**: Shared UI grouped into `common/` (`AppButton`, `AppInput`, `ConfirmDialog`, `EmptyState`, `Dialog`, `Badge`, `Pagination`, `ProtectedRoute`, `ThemeToggle`), `layout/` (`MainLayout`, `Header`, `Footer`, `Sidebar`), and `feedback/` (`LoadingSpinner`, `ErrorMessage`, `Notification`).
- **`features/`**: Feature-sliced domain modules (`auth`, `products`, `categories`, `brands`, `cart`, `wishlist`, `checkout`, `orders`, `payments`, `shipping`, `reviews`, `coupons`, `profile`, `home`, `contact`, `admin`), each encapsulating its components, pages, Axios services, TanStack Query hooks, Zod schemas, Redux slices (where applicable), and types.

## Backend Architecture (`backend/src/`)

- **`config/`**: Environment loading & automatic `DATABASE_URL` assembly (`env.ts`), singleton `PrismaClient` (`database.ts`), CORS middleware (`cors.ts`), structured JSON logger (`logger.ts`), and Multer image upload handling (`upload.ts`).
- **`modules/`**: Domain-oriented vertical slices (`auth`, `users`, `products`, `categories`, `brands`, `inventory`, `cart`, `wishlist`, `checkout`, `orders`, `payments`, `shipping`, `reviews`, `coupons`, `admin`, `contact`), each separating `*.routes.ts`, `*.controller.ts`, `*.service.ts`, and `*.repository.ts`.
- **`middlewares/`**: Authentication (`authenticate.ts`), RBAC & role authorization (`authorize.ts`), dual Zod/rule request validation (`validateRequest.ts`), global error handling including Prisma/Zod/Multer errors (`errorHandler.ts`), sliding-window rate limiting (`rateLimiter.ts`), and DB-backed `Idempotency-Key` replay protection (`idempotency.ts`).
- **`shared/`**: Domain types, RBAC permissions, pricing/shipping constants, `AppError`, HS256 JWT helpers, `PrismaSessionStore`, and OpenAPI 3.1 specification.
- **`prisma/`**: Declarative Prisma schema (`schema.prisma`), baseline SQL migrations (`migrations/`), and idempotent seed script (`seed.ts`).

## Request & Deployment Flow

```text
Browser ──► Vercel CDN (frontend/dist)
              │
              ├── Static SPA & /images/* served directly by Vercel
              └── /api/* proxied (no-cache) ──► Render Node Service (backend/)
                                                   │
                                                   └── Prisma Client ──► TiDB Cloud / MySQL 8.0+
```
