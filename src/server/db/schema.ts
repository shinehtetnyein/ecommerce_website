export interface Migration {
  version: number;
  name: string;
  statements: readonly string[];
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'initial_mysql_schema',
    statements: [
      `CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        phone VARCHAR(64) NOT NULL DEFAULT '',
        password_hash VARCHAR(255) NOT NULL,
        created_at DATETIME(3) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS user_addresses (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        label VARCHAR(100) NOT NULL,
        recipient VARCHAR(255) NOT NULL,
        phone VARCHAR(64) NOT NULL,
        address VARCHAR(500) NOT NULL,
        city VARCHAR(120) NOT NULL,
        region VARCHAR(120) NOT NULL,
        postal_code VARCHAR(32) NOT NULL DEFAULT '',
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL,
        KEY idx_user_addresses_user_id (user_id),
        CONSTRAINT fk_user_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS admins (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        created_at DATETIME(3) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS products (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        category VARCHAR(120) NOT NULL,
        brand VARCHAR(120) NOT NULL,
        price INT UNSIGNED NOT NULL,
        original_price INT UNSIGNED NULL,
        rating DOUBLE NOT NULL DEFAULT 4.8,
        review_count INT UNSIGNED NOT NULL DEFAULT 0,
        sales_count INT UNSIGNED NOT NULL DEFAULT 0,
        description TEXT NOT NULL,
        spec_processor VARCHAR(255) NOT NULL,
        spec_memory VARCHAR(255) NOT NULL,
        spec_storage VARCHAR(255) NOT NULL,
        spec_display VARCHAR(255) NOT NULL,
        spec_graphics VARCHAR(255) NOT NULL,
        spec_weight VARCHAR(120) NOT NULL,
        img_name VARCHAR(255) NOT NULL,
        is_best_seller TINYINT(1) NOT NULL DEFAULT 0,
        is_new_arrival TINYINT(1) NOT NULL DEFAULT 0,
        is_trending TINYINT(1) NOT NULL DEFAULT 0,
        is_recommended TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL,
        KEY idx_products_category (category),
        KEY idx_products_brand (brand)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS product_gallery (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        product_id INT UNSIGNED NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        KEY idx_product_gallery_product_id (product_id, sort_order),
        CONSTRAINT fk_product_gallery_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS product_variants (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        product_id INT UNSIGNED NOT NULL,
        color VARCHAR(120) NOT NULL,
        hex VARCHAR(32) NOT NULL,
        stock_qty INT UNSIGNED NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL,
        UNIQUE KEY uniq_variant_product_color (product_id, color),
        KEY idx_product_variants_product_id (product_id),
        CONSTRAINT fk_product_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS product_reviews (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        product_id INT UNSIGNED NOT NULL,
        user_id INT UNSIGNED NULL,
        author VARCHAR(255) NOT NULL,
        rating TINYINT UNSIGNED NOT NULL,
        title VARCHAR(255) NOT NULL,
        comment TEXT NOT NULL,
        verified TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL,
        KEY idx_product_reviews_product_id (product_id, created_at),
        CONSTRAINT fk_product_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        CONSTRAINT fk_product_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS promo_codes (
        code VARCHAR(64) NOT NULL PRIMARY KEY,
        type ENUM('percent', 'fixed') NOT NULL,
        value INT UNSIGNED NOT NULL,
        min_subtotal INT UNSIGNED NOT NULL DEFAULT 0,
        label VARCHAR(255) NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS cart_items (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        owner_key VARCHAR(128) NOT NULL,
        user_id INT UNSIGNED NULL,
        product_id INT UNSIGNED NOT NULL,
        variant_id INT UNSIGNED NOT NULL,
        qty INT UNSIGNED NOT NULL,
        created_at DATETIME(3) NOT NULL,
        UNIQUE KEY uniq_cart_owner_variant (owner_key, variant_id),
        KEY idx_cart_items_owner_key (owner_key),
        CONSTRAINT fk_cart_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        CONSTRAINT fk_cart_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS wishlist_items (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        owner_key VARCHAR(128) NOT NULL,
        user_id INT UNSIGNED NULL,
        product_id INT UNSIGNED NOT NULL,
        created_at DATETIME(3) NOT NULL,
        UNIQUE KEY uniq_wishlist_owner_product (owner_key, product_id),
        KEY idx_wishlist_items_owner_key (owner_key),
        CONSTRAINT fk_wishlist_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_wishlist_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS orders (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        order_code VARCHAR(64) NOT NULL UNIQUE,
        user_id INT UNSIGNED NULL,
        owner_key VARCHAR(128) NOT NULL,
        idempotency_key VARCHAR(128) NULL,
        customer_name VARCHAR(255) NOT NULL,
        customer_email VARCHAR(255) NOT NULL,
        phone_number VARCHAR(64) NOT NULL,
        address VARCHAR(500) NOT NULL,
        city VARCHAR(120) NOT NULL,
        region VARCHAR(120) NOT NULL,
        postal_code VARCHAR(32) NOT NULL DEFAULT '',
        delivery_method ENUM('standard', 'express', 'pickup') NOT NULL,
        shipping_cost INT UNSIGNED NOT NULL DEFAULT 0,
        subtotal INT UNSIGNED NOT NULL,
        discount_amount INT UNSIGNED NOT NULL DEFAULT 0,
        tax_amount INT UNSIGNED NOT NULL DEFAULT 0,
        total_amount INT UNSIGNED NOT NULL,
        promo_code VARCHAR(64) NULL,
        order_status ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL,
        payment_method ENUM('Cash On Delivery', 'Bank Transfer', 'Card Verification') NOT NULL,
        payment_status ENUM('pay_on_delivery', 'awaiting_transfer', 'pending_verification', 'verified') NOT NULL,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        UNIQUE KEY uniq_orders_owner_idempotency (owner_key, idempotency_key),
        KEY idx_orders_user_id (user_id),
        KEY idx_orders_owner_key (owner_key),
        KEY idx_orders_created_at (created_at),
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS order_items (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        order_pk INT UNSIGNED NOT NULL,
        order_code VARCHAR(64) NOT NULL,
        product_id INT UNSIGNED NULL,
        variant_id INT UNSIGNED NULL,
        product_name VARCHAR(255) NOT NULL,
        unit_price INT UNSIGNED NOT NULL,
        color VARCHAR(120) NOT NULL,
        qty INT UNSIGNED NOT NULL,
        img_name VARCHAR(255) NOT NULL,
        created_at DATETIME(3) NOT NULL,
        KEY idx_order_items_order_pk (order_pk),
        CONSTRAINT fk_order_items_order FOREIGN KEY (order_pk) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        CONSTRAINT fk_order_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS support_messages (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NULL,
        sender_name VARCHAR(255) NOT NULL,
        sender_email VARCHAR(255) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        msg TEXT NOT NULL,
        created_at DATETIME(3) NOT NULL,
        KEY idx_support_messages_created_at (created_at),
        CONSTRAINT fk_support_messages_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS sessions (
        sid VARCHAR(128) NOT NULL PRIMARY KEY,
        sess MEDIUMTEXT NOT NULL,
        expired_at BIGINT NOT NULL,
        KEY idx_sessions_expired_at (expired_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ],
  },
  {
    version: 2,
    name: 'auth_rbac_soft_deletes_idempotency_and_indexes',
    statements: [
      // Users: role, status, email verification, token revocation, brute-force lockout, timestamps, soft delete
      `ALTER TABLE users ADD COLUMN role ENUM('customer', 'vip') NOT NULL DEFAULT 'customer'`,
      `ALTER TABLE users ADD COLUMN status ENUM('active', 'suspended') NOT NULL DEFAULT 'active'`,
      `ALTER TABLE users ADD COLUMN email_verified_at DATETIME(3) NULL`,
      `ALTER TABLE users ADD COLUMN token_version INT UNSIGNED NOT NULL DEFAULT 1`,
      `ALTER TABLE users ADD COLUMN failed_login_attempts INT UNSIGNED NOT NULL DEFAULT 0`,
      `ALTER TABLE users ADD COLUMN locked_until DATETIME(3) NULL`,
      `ALTER TABLE users ADD COLUMN last_login_at DATETIME(3) NULL`,
      `ALTER TABLE users ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      `ALTER TABLE users ADD COLUMN deleted_at DATETIME(3) NULL`,
      `ALTER TABLE users ADD KEY idx_users_status_deleted (status, deleted_at)`,

      // User addresses updated_at
      `ALTER TABLE user_addresses ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,

      // Admins: RBAC role, status, token_version, lockout, timestamps, soft delete
      `ALTER TABLE admins ADD COLUMN role ENUM('super_admin', 'manager', 'inventory_clerk', 'support') NOT NULL DEFAULT 'super_admin'`,
      `ALTER TABLE admins ADD COLUMN status ENUM('active', 'suspended') NOT NULL DEFAULT 'active'`,
      `ALTER TABLE admins ADD COLUMN token_version INT UNSIGNED NOT NULL DEFAULT 1`,
      `ALTER TABLE admins ADD COLUMN failed_login_attempts INT UNSIGNED NOT NULL DEFAULT 0`,
      `ALTER TABLE admins ADD COLUMN locked_until DATETIME(3) NULL`,
      `ALTER TABLE admins ADD COLUMN last_login_at DATETIME(3) NULL`,
      `ALTER TABLE admins ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      `ALTER TABLE admins ADD COLUMN deleted_at DATETIME(3) NULL`,

      // Catalog soft deletes + timestamps + query optimization indexes
      `ALTER TABLE products ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      `ALTER TABLE products ADD COLUMN deleted_at DATETIME(3) NULL`,
      `ALTER TABLE products ADD KEY idx_products_price (price)`,
      `ALTER TABLE products ADD KEY idx_products_rating (rating)`,
      `ALTER TABLE products ADD KEY idx_products_sales (sales_count)`,
      `ALTER TABLE products ADD KEY idx_products_deleted_at (deleted_at)`,

      `ALTER TABLE product_variants ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      `ALTER TABLE product_variants ADD COLUMN deleted_at DATETIME(3) NULL`,
      `ALTER TABLE product_variants ADD KEY idx_product_variants_deleted_at (deleted_at)`,

      // Support messages timestamps + soft delete
      `ALTER TABLE support_messages ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`,
      `ALTER TABLE support_messages ADD COLUMN deleted_at DATETIME(3) NULL`,
      `ALTER TABLE support_messages ADD KEY idx_support_messages_deleted_at (deleted_at)`,

      // Orders & Order items query optimization indexes
      `ALTER TABLE orders ADD KEY idx_orders_status_created (order_status, created_at)`,
      `ALTER TABLE orders ADD KEY idx_orders_payment_status (payment_status)`,
      `ALTER TABLE orders ADD KEY idx_orders_email (customer_email)`,
      `ALTER TABLE order_items ADD KEY idx_order_items_order_code (order_code)`,
      `ALTER TABLE order_items ADD KEY idx_order_items_product_id (product_id)`,

      // Hashed password-reset & email-verification tokens
      `CREATE TABLE IF NOT EXISTS auth_tokens (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        subject_type ENUM('user', 'admin') NOT NULL,
        subject_id INT UNSIGNED NOT NULL,
        purpose ENUM('password_reset', 'email_verification') NOT NULL,
        token_hash CHAR(64) NOT NULL UNIQUE,
        expires_at DATETIME(3) NOT NULL,
        used_at DATETIME(3) NULL,
        created_at DATETIME(3) NOT NULL,
        KEY idx_auth_tokens_subject (subject_type, subject_id, purpose),
        KEY idx_auth_tokens_expires (expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // HTTP Idempotency-Key persistence across critical mutations
      `CREATE TABLE IF NOT EXISTS idempotency_keys (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        scope_key VARCHAR(160) NOT NULL,
        idem_key VARCHAR(128) NOT NULL,
        request_hash CHAR(64) NOT NULL,
        status_code SMALLINT UNSIGNED NOT NULL,
        response_json MEDIUMTEXT NOT NULL,
        created_at DATETIME(3) NOT NULL,
        expires_at DATETIME(3) NOT NULL,
        UNIQUE KEY uniq_idempotency_scope_key (scope_key, idem_key),
        KEY idx_idempotency_expires (expires_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      // Backfill seeded accounts safely
      `UPDATE users SET email_verified_at = created_at, updated_at = created_at WHERE email_verified_at IS NULL`,
      `UPDATE admins SET updated_at = created_at`,
      `UPDATE products SET updated_at = created_at`,
      `UPDATE product_variants SET updated_at = created_at`,
      `UPDATE support_messages SET updated_at = created_at`,
    ],
  },
];
