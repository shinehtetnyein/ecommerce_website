-- Baseline Prisma migration matching the Vanguard Atelier MySQL/TiDB schema
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(64) NOT NULL DEFAULT '',
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'vip') NOT NULL DEFAULT 'customer',
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `email_verified_at` DATETIME(3) NULL,
  `token_version` INT UNSIGNED NOT NULL DEFAULT 1,
  `failed_login_attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` DATETIME(3) NULL,
  `last_login_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deleted_at` DATETIME(3) NULL,
  UNIQUE INDEX `users_email_key`(`email`),
  INDEX `idx_users_status_deleted`(`status`, `deleted_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_addresses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `label` VARCHAR(100) NOT NULL,
  `recipient` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(64) NOT NULL,
  `address` VARCHAR(500) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `region` VARCHAR(120) NOT NULL,
  `postal_code` VARCHAR(32) NOT NULL DEFAULT '',
  `is_default` BOOLEAN NOT NULL DEFAULT false,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `idx_user_addresses_user_id`(`user_id`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_user_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin', 'manager', 'inventory_clerk', 'support') NOT NULL DEFAULT 'super_admin',
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `token_version` INT UNSIGNED NOT NULL DEFAULT 1,
  `failed_login_attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` DATETIME(3) NULL,
  `last_login_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deleted_at` DATETIME(3) NULL,
  UNIQUE INDEX `admins_email_key`(`email`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `category` VARCHAR(120) NOT NULL,
  `brand` VARCHAR(120) NOT NULL,
  `price` INT UNSIGNED NOT NULL,
  `original_price` INT UNSIGNED NULL,
  `rating` DOUBLE NOT NULL DEFAULT 4.8,
  `review_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `sales_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `description` TEXT NOT NULL,
  `spec_processor` VARCHAR(255) NOT NULL,
  `spec_memory` VARCHAR(255) NOT NULL,
  `spec_storage` VARCHAR(255) NOT NULL,
  `spec_display` VARCHAR(255) NOT NULL,
  `spec_graphics` VARCHAR(255) NOT NULL,
  `spec_weight` VARCHAR(120) NOT NULL,
  `img_name` VARCHAR(255) NOT NULL,
  `is_best_seller` BOOLEAN NOT NULL DEFAULT false,
  `is_new_arrival` BOOLEAN NOT NULL DEFAULT false,
  `is_trending` BOOLEAN NOT NULL DEFAULT false,
  `is_recommended` BOOLEAN NOT NULL DEFAULT false,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deleted_at` DATETIME(3) NULL,
  UNIQUE INDEX `products_slug_key`(`slug`),
  INDEX `idx_products_category`(`category`),
  INDEX `idx_products_brand`(`brand`),
  INDEX `idx_products_price`(`price`),
  INDEX `idx_products_rating`(`rating`),
  INDEX `idx_products_sales`(`sales_count`),
  INDEX `idx_products_deleted_at`(`deleted_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_gallery` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `sort_order` INTEGER NOT NULL DEFAULT 0,
  INDEX `idx_product_gallery_product_id`(`product_id`, `sort_order`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_product_gallery_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_variants` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `color` VARCHAR(120) NOT NULL,
  `hex` VARCHAR(32) NOT NULL,
  `stock_qty` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deleted_at` DATETIME(3) NULL,
  INDEX `idx_product_variants_product_id`(`product_id`),
  INDEX `idx_product_variants_deleted_at`(`deleted_at`),
  UNIQUE INDEX `uniq_variant_product_color`(`product_id`, `color`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_product_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `author` VARCHAR(255) NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `comment` TEXT NOT NULL,
  `verified` BOOLEAN NOT NULL DEFAULT false,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `idx_product_reviews_product_id`(`product_id`, `created_at`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_product_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_product_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `promo_codes` (
  `code` VARCHAR(64) NOT NULL,
  `type` ENUM('percent', 'fixed') NOT NULL,
  `value` INT UNSIGNED NOT NULL,
  `min_subtotal` INT UNSIGNED NOT NULL DEFAULT 0,
  `label` VARCHAR(255) NOT NULL,
  `active` BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_key` VARCHAR(128) NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `variant_id` INT UNSIGNED NOT NULL,
  `qty` INT UNSIGNED NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `idx_cart_items_owner_key`(`owner_key`),
  UNIQUE INDEX `uniq_cart_owner_variant`(`owner_key`, `variant_id`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_cart_items_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wishlist_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_key` VARCHAR(128) NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `idx_wishlist_items_owner_key`(`owner_key`),
  UNIQUE INDEX `uniq_wishlist_owner_product`(`owner_key`, `product_id`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_wishlist_items_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_wishlist_items_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_code` VARCHAR(64) NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `owner_key` VARCHAR(128) NOT NULL,
  `idempotency_key` VARCHAR(128) NULL,
  `customer_name` VARCHAR(255) NOT NULL,
  `customer_email` VARCHAR(255) NOT NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `address` VARCHAR(500) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `region` VARCHAR(120) NOT NULL,
  `postal_code` VARCHAR(32) NOT NULL DEFAULT '',
  `delivery_method` ENUM('standard', 'express', 'pickup') NOT NULL,
  `shipping_cost` INT UNSIGNED NOT NULL DEFAULT 0,
  `subtotal` INT UNSIGNED NOT NULL,
  `discount_amount` INT UNSIGNED NOT NULL DEFAULT 0,
  `tax_amount` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_amount` INT UNSIGNED NOT NULL,
  `promo_code` VARCHAR(64) NULL,
  `order_status` ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL,
  `payment_method` ENUM('Cash On Delivery', 'Bank Transfer', 'Card Verification') NOT NULL,
  `payment_status` ENUM('pay_on_delivery', 'awaiting_transfer', 'pending_verification', 'verified') NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `orders_order_code_key`(`order_code`),
  INDEX `idx_orders_user_id`(`user_id`),
  INDEX `idx_orders_owner_key`(`owner_key`),
  INDEX `idx_orders_created_at`(`created_at`),
  INDEX `idx_orders_status_created`(`order_status`, `created_at`),
  INDEX `idx_orders_payment_status`(`payment_status`),
  INDEX `idx_orders_email`(`customer_email`),
  UNIQUE INDEX `uniq_orders_owner_idempotency`(`owner_key`, `idempotency_key`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_pk` INT UNSIGNED NOT NULL,
  `order_code` VARCHAR(64) NOT NULL,
  `product_id` INT UNSIGNED NULL,
  `variant_id` INT UNSIGNED NULL,
  `product_name` VARCHAR(255) NOT NULL,
  `unit_price` INT UNSIGNED NOT NULL,
  `color` VARCHAR(120) NOT NULL,
  `qty` INT UNSIGNED NOT NULL,
  `img_name` VARCHAR(255) NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `idx_order_items_order_pk`(`order_pk`),
  INDEX `idx_order_items_order_code`(`order_code`),
  INDEX `idx_order_items_product_id`(`product_id`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_pk`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `support_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NULL,
  `sender_name` VARCHAR(255) NOT NULL,
  `sender_email` VARCHAR(255) NOT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `msg` TEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deleted_at` DATETIME(3) NULL,
  INDEX `idx_support_messages_created_at`(`created_at`),
  INDEX `idx_support_messages_deleted_at`(`deleted_at`),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_support_messages_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sessions` (
  `sid` VARCHAR(128) NOT NULL,
  `sess` MEDIUMTEXT NOT NULL,
  `expired_at` BIGINT NOT NULL,
  INDEX `idx_sessions_expired_at`(`expired_at`),
  PRIMARY KEY (`sid`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auth_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `subject_type` ENUM('user', 'admin') NOT NULL,
  `subject_id` INT UNSIGNED NOT NULL,
  `purpose` ENUM('password_reset', 'email_verification') NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME(3) NOT NULL,
  `used_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `auth_tokens_token_hash_key`(`token_hash`),
  INDEX `idx_auth_tokens_subject`(`subject_type`, `subject_id`, `purpose`),
  INDEX `idx_auth_tokens_expires`(`expires_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `idempotency_keys` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `scope_key` VARCHAR(160) NOT NULL,
  `idem_key` VARCHAR(128) NOT NULL,
  `request_hash` CHAR(64) NOT NULL,
  `status_code` SMALLINT UNSIGNED NOT NULL,
  `response_json` MEDIUMTEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `expires_at` DATETIME(3) NOT NULL,
  INDEX `idx_idempotency_expires`(`expires_at`),
  UNIQUE INDEX `uniq_idempotency_scope_key`(`scope_key`, `idem_key`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
