# Database Design — Prisma & MySQL / TiDB Cloud

## Overview

Persistence is managed via **Prisma ORM (`@prisma/client` v6)** targeting **MySQL 8.0+** and **TiDB Cloud Serverless**. All Prisma models use explicit `@@map` and `@map` directives matching the relational snake_case schema.

Source of truth: [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma)

## Core Entities & Relationships

| Table | Prisma Model | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- | :--- |
| `users` | `User` | Customer accounts, roles (`customer`, `vip`), lockout state, `token_version`, soft delete | `UNIQUE(email)`, `idx_users_status_deleted` |
| `user_addresses` | `UserAddress` | Saved customer delivery addresses | `FK(user_id) -> users.id CASCADE` |
| `admins` | `Admin` | Store operators with RBAC roles (`super_admin`, `manager`, `inventory_clerk`, `support`) | `UNIQUE(email)` |
| `products` | `Product` | Laptop catalog, specs, pricing, ratings, collection flags, soft delete | `UNIQUE(slug)`, category/brand/price/rating/sales indexes |
| `product_gallery` | `ProductGallery` | Ordered product image gallery URLs | `FK(product_id) -> products.id CASCADE` |
| `product_variants` | `ProductVariant` | Colorways, hex swatches, and variant stock quantities | `UNIQUE(product_id, color)`, soft delete index |
| `product_reviews` | `ProductReview` | Customer ratings and reviews (transactional aggregate sync) | `FK(product_id) CASCADE`, `FK(user_id) SET NULL` |
| `promo_codes` | `PromoCode` | Active percentage/fixed discount codes (`STUDIO10`, `WELCOME50`) | `PK(code)` |
| `cart_items` | `CartItem` | Guest (`guest:<uuid>`) and signed-in (`user:<id>`) shopping bag items | `UNIQUE(owner_key, variant_id)` |
| `wishlist_items` | `WishlistItem` | Saved products per owner key | `UNIQUE(owner_key, product_id)` |
| `orders` | `Order` | Order header, shipping/tax totals, promo, delivery/payment enums, idempotency key | `UNIQUE(order_code)`, `UNIQUE(owner_key, idempotency_key)` |
| `order_items` | `OrderItem` | Immutable line-item snapshots captured at checkout | `FK(order_pk) CASCADE` |
| `support_messages` | `SupportMessage` | Customer inquiries from `/contact` | `idx_support_messages_created_at`, soft delete |
| `sessions` | `Session` | Persistent Express session storage via `PrismaSessionStore` | `PK(sid)`, `idx_sessions_expired_at` |
| `auth_tokens` | `AuthToken` | SHA-256 hashed single-use password reset & email verification tokens | `UNIQUE(token_hash)` |
| `idempotency_keys` | `IdempotencyKey` | HTTP `Idempotency-Key` response cache for replay protection | `UNIQUE(scope_key, idem_key)` |

## Connection Resolution

`backend/src/config/env.ts` supports both:
1. Explicit `DATABASE_URL` (`mysql://user:pass@host:port/db?sslaccept=strict`)
2. Individual `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED`, and `DB_SSL_CA` variables (automatically assembled into `DATABASE_URL` at startup for seamless Render + TiDB Cloud compatibility).

## Transactions & Integrity

- **Checkout (`checkout.service.ts`)**: Atomically checks variant stock, decrements `product_variants.stock_qty` with `gte: qty` guard, increments `products.sales_count`, inserts `orders` + `order_items`, and clears `cart_items`.
- **Cancellation (`orders.service.ts`)**: Atomically restores variant stock and transitions order status to `cancelled`.
- **Reviews (`reviews.repository.ts`)**: Atomically inserts the review and recalculates `products.rating` and `products.review_count`.
- **Guest Merge (`cart.repository.ts`, `wishlist.repository.ts`)**: Merges guest cart and wishlist rows into `user:<id>` upon sign-in or registration.
