# Vanguard Atelier — Full-Stack E-Commerce Monorepo

A full-stack luxury computing storefront and RBAC admin console built with a clean **frontend / backend / docs** monorepo architecture.

## Tech Stack

- **Frontend (`frontend/`)**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Redux Toolkit, TanStack Query, Axios, React Router 7, Zod, Motion, Lucide Icons
- **Backend (`backend/`)**: Node.js, Express 5, TypeScript, Prisma ORM 6 (MySQL 8.0+ / TiDB Cloud), Express Session (`PrismaSessionStore`), HS256 JWT, Multer, Swagger UI, Zod, Vitest + Supertest

## Project Structure

```text
ecommerce_website/
├── frontend/                  # Feature-sliced React SPA (Redux Toolkit + TanStack Query + Axios)
│   ├── public/                # Static assets & product imagery
│   └── src/
│       ├── app/               # App shell, router, Redux store, providers, theme tokens
│       ├── assets/            # Curated image/icon/font references
│       ├── components/        # common/, layout/, feedback/
│       ├── features/          # auth, products, categories, brands, cart, wishlist,
│       │                      # checkout, orders, payments, shipping, reviews, coupons,
│       │                      # profile, home, contact, admin
│       ├── services/          # Axios instance, API endpoints, storage adapters
│       ├── hooks/             # Store, Redux, debounce, observer, document title hooks
│       ├── utils/             # Formatting & validation utilities
│       ├── constants/         # Status labels, pricing constants, RBAC permissions
│       ├── types/             # Shared TypeScript interfaces
│       └── styles/            # Tailwind v4 & CSS theme variables
├── backend/                   # Modular Express + Prisma API
│   ├── prisma/                # schema.prisma, migrations/, seed.ts
│   ├── src/
│   │   ├── config/            # env, database (Prisma), cors, logger, upload
│   │   ├── modules/           # auth, users, products, categories, brands, inventory,
│   │   │                      # cart, wishlist, checkout, orders, payments, shipping,
│   │   │                      # reviews, coupons, admin, contact
│   │   ├── middlewares/       # authenticate, authorize, validateRequest, errorHandler, rateLimiter, idempotency
│   │   ├── shared/            # errors, interfaces, types, utils, constants
│   │   ├── routes/            # Root API v1 router
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/                 # unit/, integration/, helpers/
└── docs/                      # Architecture, database, API, and development guides
```

## Quick Start

```bash
npm install
npm run prisma:generate
npm run db:seed
npm run dev
```

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [API Documentation](docs/api-documentation.md)
- [Development & Deployment Guide](docs/development-guide.md)
