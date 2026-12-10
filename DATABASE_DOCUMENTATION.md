# Database Documentation — Vanguard Atelier MySQL Schema

## 1. Database Overview & Configuration

- **DBMS:** MySQL (relational, `InnoDB` storage engine across all tables)
- **Character Set & Collation:** `utf8mb4` / `utf8mb4_unicode_ci`
- **Timestamps:** Precision `DATETIME(3)` stored in UTC (`timezone: 'Z'` on pool connections; converted via `toMySqlDatetime` and `toIsoString` in [`src/server/db/client.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/client.ts))
- **Migrations Engine:** Sequential migration runner in [`src/server/db/migrate.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/migrate.ts) tracking applied DDL versions in `schema_migrations` across Migration v1 (`initial_mysql_schema`) and Migration v2 (`auth_rbac_soft_deletes_idempotency_and_indexes`) defined in [`src/server/db/schema.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/schema.ts).
- **Backup & Inspection Utilities:** Managed via [`src/server/db/backup.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/backup.ts) (dumps 17 tables to `backups/*.json`, atomic temp write + rename, and transactional JSON restore with `SET FOREIGN_KEY_CHECKS = 0`) and [`src/server/db/inspect.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/inspect.ts).

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ user_addresses : "owns"
    users ||--o{ cart_items : "holds"
    users ||--o{ wishlist_items : "saves"
    users ||--o{ orders : "places"
    users ||--o{ product_reviews : "writes"
    users ||--o{ support_messages : "submits"
    users ||--o{ auth_tokens : "subject user"
    admins ||--o{ auth_tokens : "subject admin"

    products ||--o{ product_gallery : "displays"
    products ||--o{ product_variants : "has finishes"
    products ||--o{ product_reviews : "receives"
    products ||--o{ cart_items : "referenced in"
    products ||--o{ wishlist_items : "wishlisted in"
    products ||--o{ order_items : "snapshot of"

    product_variants ||--o{ cart_items : "selected variant"
    product_variants ||--o{ order_items : "purchased variant"

    orders ||--|{ order_items : "contains"

    users {
        int id PK
        string name
        string email UK
        string phone
        string password_hash
        enum role
        enum status
        datetime email_verified_at
        int token_version
        int failed_login_attempts
        datetime locked_until
        datetime last_login_at
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    user_addresses {
        int id PK
        int user_id FK
        string label
        string recipient
        string phone
        string address
        string city
        string region
        string postal_code
        tinyint is_default
    }

    admins {
        int id PK
        string name
        string email UK
        string password_hash
        enum role
        enum status
        int token_version
        int failed_login_attempts
        datetime locked_until
        datetime last_login_at
        datetime deleted_at
    }

    products {
        int id PK
        string name
        string slug UK
        string category
        string brand
        int price
        int original_price
        double rating
        int review_count
        int sales_count
        string img_name
        datetime deleted_at
    }

    product_variants {
        int id PK
        int product_id FK
        string color
        string hex
        int stock_qty
        datetime deleted_at
    }

    product_gallery {
        int id PK
        int product_id FK
        string image_url
        int sort_order
    }

    product_reviews {
        int id PK
        int product_id FK
        int user_id FK
        string author
        tinyint rating
        string title
        text comment
        tinyint verified
    }

    promo_codes {
        string code PK
        enum type
        int value
        int min_subtotal
        string label
        tinyint active
    }

    cart_items {
        int id PK
        string owner_key
        int user_id FK
        int product_id FK
        int variant_id FK
        int qty
    }

    wishlist_items {
        int id PK
        string owner_key
        int user_id FK
        int product_id FK
    }

    orders {
        int id PK
        string order_code UK
        int user_id FK
        string owner_key
        string idempotency_key
        string customer_email
        enum delivery_method
        int subtotal
        int discount_amount
        int shipping_cost
        int tax_amount
        int total_amount
        string promo_code
        enum order_status
        enum payment_method
        enum payment_status
    }

    order_items {
        int id PK
        int order_pk FK
        string order_code
        int product_id FK
        int variant_id FK
        string product_name
        int unit_price
        string color
        int qty
    }

    support_messages {
        int id PK
        int user_id FK
        string sender_name
        string sender_email
        string subject
        text msg
        datetime deleted_at
    }

    auth_tokens {
        int id PK
        enum subject_type
        int subject_id
        enum purpose
        char token_hash UK
        datetime expires_at
        datetime used_at
    }

    idempotency_keys {
        int id PK
        string scope_key
        string idem_key
        char request_hash
        smallint status_code
        mediumtext response_json
        datetime expires_at
    }

    sessions {
        string sid PK
        mediumtext sess
        bigint expired_at
    }

    schema_migrations {
        int version PK
        string name
        datetime applied_at
    }
```

*(Note: `auth_tokens.subject_id` is a polymorphic reference resolved via `(subject_type, subject_id)` and `orders.promo_code` stores a string snapshot without a hard foreign key to allow promo deletion without breaking historical orders.)*

---

## 3. Complete Table & Column Reference

### 3.1 `schema_migrations`
Tracks applied DDL versions created by [`src/server/db/migrate.ts`](file:///d:/shine/web_developement_file/my_portfolio/ecommerce_website/src/server/db/migrate.ts).

| Column | Type | Null | Default / Extra | Key | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `version` | `INT` | NO | — | `PK` | Sequential migration version (`1`, `2`) |
| `name` | `VARCHAR(255)` | NO | — | — | Migration identifier (`initial_mysql_schema`, etc.) |
| `applied_at` | `DATETIME(3)` | NO | — | — | UTC completion timestamp |

---

### 3.2 `users`
Customer accounts, credentials, security lockouts, verification state, and soft-delete flags.

| Column | Type | Null | Default / Extra | Key | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | NO | `AUTO_INCREMENT` | `PK` | Unique customer ID |
| `name` | `VARCHAR(255)` | NO | — | — | Full display name |
| `email` | `VARCHAR(255)` | NO | — | `UNIQUE` | Lowercased email check in queries |
| `phone` | `VARCHAR(64)` | NO | `''` | — | Contact phone number |
| `password_hash` | `VARCHAR(255)` | NO | — | — | Bcrypt hash (cost 10) |
| `role` | `ENUM('customer', 'vip')` | NO | `'customer'` | `idx_users_status_deleted` | Customer tier |
| `status` | `ENUM('active', 'suspended')` | NO | `'active'` | `idx_users_status_deleted` | Active or suspended flag |
| `email_verified_at` | `DATETIME(3)` | YES | `NULL` | — | UTC verification timestamp |
| `token_version` | `INT UNSIGNED` | NO | `1` | — | Bumped on password change/reset, suspend, soft-delete, `logout-all` |
| `failed_login_attempts` | `INT UNSIGNED` | NO | `0` | — | Consecutive bad password count |
| `locked_until` | `DATETIME(3)` | YES | `NULL` | — | Lockout expiration (`+5 min` at 5 failures) |
| `last_login_at` | `DATETIME(3)` | YES | `NULL` | — | Most recent successful sign-in |
| `created_at` | `DATETIME(3)` | NO | — | — | Creation timestamp |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | — | Last modification timestamp |
| `deleted_at` | `DATETIME(3)` | YES | `NULL` | `idx_users_status_deleted` | Soft-delete timestamp |

---

### 3.3 `user_addresses`
Customer saved delivery address book.

| Column | Type | Null | Default / Extra | Key / Constraint | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | NO | `AUTO_INCREMENT` | `PK` | Address ID |
| `user_id` | `INT UNSIGNED` | NO | — | `idx_user_addresses_user_id`, FK -> `users(id)` `ON DELETE CASCADE` | Owner user ID |
| `label` | `VARCHAR(100)` | NO | — | — | Label (e.g., `"Home Studio"`) |
| `recipient` | `VARCHAR(255)` | NO | — | — | Delivery recipient name |
| `phone` | `VARCHAR(64)` | NO | — | — | Delivery phone |
| `address` | `VARCHAR(500)` | NO | — | — | Street address line |
| `city` | `VARCHAR(120)` | NO | — | — | City |
| `region` | `VARCHAR(120)` | NO | — | — | State / province / region |
| `postal_code` | `VARCHAR(32)` | NO | `''` | — | Postal/ZIP code |
| `is_default` | `TINYINT(1)` | NO | `0` | — | `1` marks default pre-fill address |
| `created_at` | `DATETIME(3)` | NO | — | — | Created UTC timestamp |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | — | Updated UTC timestamp |

---

### 3.4 `admins`
Operations console operator accounts with RBAC roles and lockouts.

| Column | Type | Null | Default / Extra | Key | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | NO | `AUTO_INCREMENT` | `PK` | Admin operator ID |
| `name` | `VARCHAR(255)` | NO | — | — | Operator name |
| `email` | `VARCHAR(255)` | NO | — | `UNIQUE` | Login email |
| `password_hash` | `VARCHAR(255)` | NO | — | — | Bcrypt password digest |
| `role` | `ENUM('super_admin', 'manager', 'inventory_clerk', 'support')` | NO | `'super_admin'` | — | RBAC role mapping permissions |
| `status` | `ENUM('active', 'suspended')` | NO | `'active'` | — | Account active state |
| `token_version` | `INT UNSIGNED` | NO | `1` | — | Bumped on password change, suspend, or role change |
| `failed_login_attempts` | `INT UNSIGNED` | NO | `0` | — | Consecutive login failures |
| `locked_until` | `DATETIME(3)` | YES | `NULL` | — | Brute-force lock expiry |
| `last_login_at` | `DATETIME(3)` | YES | `NULL` | — | Last login timestamp |
| `created_at` | `DATETIME(3)` | NO | — | — | Created UTC timestamp |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | — | Updated UTC timestamp |
| `deleted_at` | `DATETIME(3)` | YES | `NULL` | — | Soft-delete timestamp |

---

### 3.5 `products`, `product_variants`, `product_gallery`, `product_reviews`

#### `products`
| Column | Type | Null | Default / Extra | Indexes / Constraints | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | NO | `AUTO_INCREMENT` | `PK` | Product ID |
| `name` | `VARCHAR(255)` | NO | — | — | Laptop model title |
| `slug` | `VARCHAR(255)` | NO | — | `UNIQUE` | URL slug |
| `category` | `VARCHAR(120)` | NO | — | `idx_products_category` | `Ultrabooks`, `Gaming`, `Business`, `Everyday`, etc. |
| `brand` | `VARCHAR(120)` | NO | — | `idx_products_brand` | `XPS`, `Alienware`, `Latitude`, `Inspiron`, etc. |
| `price` | `INT UNSIGNED` | NO | — | `idx_products_price` | Current USD integer price |
| `original_price` | `INT UNSIGNED` | YES | `NULL` | — | Optional compare-at MSRP |
| `rating` | `DOUBLE` | NO | `4.8` | `idx_products_rating` | Cached average review rating |
| `review_count` | `INT UNSIGNED` | NO | `0` | — | Cached total review count |
| `sales_count` | `INT UNSIGNED` | NO | `0` | `idx_products_sales` | Cumulative purchased units |
| `description` | `TEXT` | NO | — | — | Marketing & build copy |
| `spec_processor` | `VARCHAR(255)` | NO | — | — | CPU specification |
| `spec_memory` | `VARCHAR(255)` | NO | — | — | RAM specification |
| `spec_storage` | `VARCHAR(255)` | NO | — | — | SSD storage specification |
| `spec_display` | `VARCHAR(255)` | NO | — | — | Panel resolution & refresh rate |
| `spec_graphics` | `VARCHAR(255)` | NO | — | — | GPU specification |
| `spec_weight` | `VARCHAR(120)` | NO | — | — | Weight string (`kg` / `lbs`) |
| `img_name` | `VARCHAR(255)` | NO | — | — | Filename or path resolved by `resolveImageUrl` |
| `is_best_seller` | `TINYINT(1)` | NO | `0` | — | Collection flag |
| `is_new_arrival` | `TINYINT(1)` | NO | `0` | — | Collection flag |
| `is_trending` | `TINYINT(1)` | NO | `0` | — | Collection flag |
| `is_recommended` | `TINYINT(1)` | NO | `0` | — | Collection flag |
| `created_at`, `updated_at` | `DATETIME(3)` | NO | — | — | Timestamps |
| `deleted_at` | `DATETIME(3)` | YES | `NULL` | `idx_products_deleted_at` | Soft-delete timestamp |

#### `product_variants`
Stores finish colors and live sellable SKU stock per product.
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `product_id INT UNSIGNED NOT NULL` (FK -> `products(id)` `ON DELETE CASCADE`, index `idx_product_variants_product_id`)
- `color VARCHAR(120) NOT NULL`, `hex VARCHAR(32) NOT NULL`, `stock_qty INT UNSIGNED NOT NULL DEFAULT 0`
- `created_at DATETIME(3) NOT NULL`, `updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`, `deleted_at DATETIME(3) NULL` (`idx_product_variants_deleted_at`)
- Composite unique constraint: `UNIQUE KEY uniq_variant_product_color (product_id, color)`

#### `product_gallery`
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `product_id INT UNSIGNED NOT NULL` (FK -> `products(id)` `ON DELETE CASCADE`)
- `image_url VARCHAR(500) NOT NULL`, `sort_order INT NOT NULL DEFAULT 0`
- Index: `KEY idx_product_gallery_product_id (product_id, sort_order)`

#### `product_reviews`
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `product_id INT UNSIGNED NOT NULL` (FK -> `products(id)` `ON DELETE CASCADE`)
- `user_id INT UNSIGNED NULL` (FK -> `users(id)` `ON DELETE SET NULL`)
- `author VARCHAR(255) NOT NULL`, `rating TINYINT UNSIGNED NOT NULL`, `title VARCHAR(255) NOT NULL`, `comment TEXT NOT NULL`, `verified TINYINT(1) NOT NULL DEFAULT 0`, `created_at DATETIME(3) NOT NULL`
- Index: `KEY idx_product_reviews_product_id (product_id, created_at)`

---

### 3.6 `promo_codes`, `cart_items`, `wishlist_items`

#### `promo_codes`
- `code VARCHAR(64) PK`, `type ENUM('percent', 'fixed')`, `value INT UNSIGNED`, `min_subtotal INT UNSIGNED DEFAULT 0`, `label VARCHAR(255)`, `active TINYINT(1) DEFAULT 1`

#### `cart_items`
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `owner_key VARCHAR(128) NOT NULL` (`user:<id>` or `guest:<uuid>`, indexed by `idx_cart_items_owner_key`)
- `user_id INT UNSIGNED NULL` (FK -> `users(id)` `ON DELETE CASCADE`)
- `product_id INT UNSIGNED NOT NULL` (FK -> `products(id)` `ON DELETE CASCADE`)
- `variant_id INT UNSIGNED NOT NULL` (FK -> `product_variants(id)` `ON DELETE CASCADE`)
- `qty INT UNSIGNED NOT NULL`, `created_at DATETIME(3) NOT NULL`
- Unique constraint: `UNIQUE KEY uniq_cart_owner_variant (owner_key, variant_id)`

#### `wishlist_items`
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `owner_key VARCHAR(128) NOT NULL` (indexed by `idx_wishlist_items_owner_key`)
- `user_id INT UNSIGNED NULL` (FK -> `users(id)` `ON DELETE CASCADE`)
- `product_id INT UNSIGNED NOT NULL` (FK -> `products(id)` `ON DELETE CASCADE`)
- `created_at DATETIME(3) NOT NULL`
- Unique constraint: `UNIQUE KEY uniq_wishlist_owner_product (owner_key, product_id)`

---

### 3.7 `orders` & `order_items`

#### `orders`
| Column | Type | Null | Constraints / Indexes | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `INT UNSIGNED` | NO | `AUTO_INCREMENT PK` | Internal numeric key (`orderPk`) |
| `order_code` | `VARCHAR(64)` | NO | `UNIQUE` | Public reference (`ORD-${1000 + id}`) |
| `user_id` | `INT UNSIGNED` | YES | `idx_orders_user_id`, FK -> `users(id)` `ON DELETE SET NULL` | Customer ID |
| `owner_key` | `VARCHAR(128)` | NO | `idx_orders_owner_key`, `uniq_orders_owner_idempotency` | Owner identifier (`user:<id>`) |
| `idempotency_key` | `VARCHAR(128)` | YES | `uniq_orders_owner_idempotency` | Client/header checkout idempotency token |
| `customer_name`, `customer_email`, `phone_number` | `VARCHAR` | NO | `idx_orders_email` | Customer snapshot at order time |
| `address`, `city`, `region`, `postal_code` | `VARCHAR` | NO | — | Shipping address snapshot |
| `delivery_method` | `ENUM('standard', 'express', 'pickup')` | NO | — | Delivery option |
| `shipping_cost`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount` | `INT UNSIGNED` | NO | — | Authoritative server-calculated integers (USD) |
| `promo_code` | `VARCHAR(64)` | YES | — | Applied promo code snapshot |
| `order_status` | `ENUM('pending','confirmed','processing','shipped','delivered','cancelled')` | NO | `idx_orders_status_created` | Fulfillment state |
| `payment_method` | `ENUM('Cash On Delivery','Bank Transfer','Card Verification')` | NO | — | Selected payment method |
| `payment_status` | `ENUM('pay_on_delivery','awaiting_transfer','pending_verification','verified')` | NO | `idx_orders_payment_status` | Verification state |
| `created_at`, `updated_at` | `DATETIME(3)` | NO | `idx_orders_created_at`, `idx_orders_status_created` | Order timestamps |

#### `order_items`
Line-item price/name snapshots preserving historical accuracy even if catalog prices change or products/variants are archived.
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `order_pk INT UNSIGNED NOT NULL` (FK -> `orders(id)` `ON DELETE CASCADE`, `idx_order_items_order_pk`)
- `order_code VARCHAR(64) NOT NULL` (`idx_order_items_order_code`)
- `product_id INT UNSIGNED NULL` (FK -> `products(id)` `ON DELETE SET NULL`, `idx_order_items_product_id`)
- `variant_id INT UNSIGNED NULL` (FK -> `product_variants(id)` `ON DELETE SET NULL`)
- `product_name VARCHAR(255)`, `unit_price INT UNSIGNED`, `color VARCHAR(120)`, `qty INT UNSIGNED`, `img_name VARCHAR(255)`, `created_at DATETIME(3)`

---

### 3.8 `support_messages`, `auth_tokens`, `idempotency_keys`, `sessions`

#### `support_messages`
- `id INT UNSIGNED AUTO_INCREMENT PK`, `user_id INT UNSIGNED NULL` (FK -> `users(id)` `ON DELETE SET NULL`), `sender_name VARCHAR(255)`, `sender_email VARCHAR(255)`, `subject VARCHAR(255)`, `msg TEXT`, `created_at DATETIME(3)`, `updated_at DATETIME(3)`, `deleted_at DATETIME(3) NULL`
- Indexes: `idx_support_messages_created_at (created_at)`, `idx_support_messages_deleted_at (deleted_at)`

#### `auth_tokens`
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `subject_type ENUM('user', 'admin') NOT NULL`, `subject_id INT UNSIGNED NOT NULL`
- `purpose ENUM('password_reset', 'email_verification') NOT NULL`
- `token_hash CHAR(64) NOT NULL UNIQUE` (SHA-256 hex digest of raw 32-byte token)
- `expires_at DATETIME(3) NOT NULL` (`idx_auth_tokens_expires`), `used_at DATETIME(3) NULL`, `created_at DATETIME(3) NOT NULL`
- Composite index: `KEY idx_auth_tokens_subject (subject_type, subject_id, purpose)`

#### `idempotency_keys`
- `id INT UNSIGNED AUTO_INCREMENT PK`
- `scope_key VARCHAR(160) NOT NULL`, `idem_key VARCHAR(128) NOT NULL` (`UNIQUE uniq_idempotency_scope_key (scope_key, idem_key)`)
- `request_hash CHAR(64) NOT NULL` (SHA-256 of canonical params/body/file)
- `status_code SMALLINT UNSIGNED NOT NULL`, `response_json MEDIUMTEXT NOT NULL`
- `created_at DATETIME(3) NOT NULL`, `expires_at DATETIME(3) NOT NULL` (`idx_idempotency_expires`)

#### `sessions`
- `sid VARCHAR(128) PRIMARY KEY`, `sess MEDIUMTEXT NOT NULL`, `expired_at BIGINT NOT NULL` (`idx_sessions_expired_at`)

---

## 4. Key Database Workflows

1. **Atomic Stock Deduction at Checkout (`orderService.checkout`):** Executes inside `runInTransaction`: verifies idempotency, hydrates active cart items joined to non-deleted products/variants, runs `UPDATE product_variants SET stock_qty = stock_qty - ? ... WHERE id = ? AND stock_qty >= ? AND deleted_at IS NULL` (`affectedRows === 1` check prevents negative stock under concurrency), increments `products.sales_count`, inserts `orders` + `order_items`, assigns `ORD-${1000 + orderPk}`, and clears `cart_items`. Any failure rolls back the entire transaction cleanly.
2. **Row-Locked Token Consumption (`authTokenRepository.consumeToken`):** Inside `runInTransaction`, executes `SELECT ... FROM auth_tokens WHERE token_hash = ? AND purpose = ? AND used_at IS NULL AND expires_at > ? FOR UPDATE` so concurrent consumption requests cannot redeem the same reset or verification token twice.
3. **Guest-to-User Merge (`cartRepository.mergeGuestCart` & `wishlistRepository.mergeGuestWishlist`):** Runs transactionally during `login` and `register`. Reassigns `owner_key = 'user:<id>'` and `user_id = <id>`, summing duplicate SKU quantities up to available variant `stock_qty` while deleting redundant guest rows.
4. **Cascades vs. Soft-Delete Auditing:** Products, variants, users, admins, and support messages use `deleted_at` timestamps for non-destructive archiving and admin **Restore** actions, whereas `user_addresses`, `cart_items`, `wishlist_items`, `product_gallery`, and `order_items` rely on `ON DELETE CASCADE` / `SET NULL` foreign keys to preserve referential integrity.
