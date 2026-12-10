import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { DEFAULT_PROMO_CODES } from '../../shared/constants.js';
import { DB_CONFIG } from '../config/env.js';
import {
  closePool,
  executeSql,
  queryOne,
  runInTransaction,
  toMySqlDatetime,
} from './client.js';
import { runMigrations } from './migrate.js';

function daysAgoMysql(days: number): string {
  return toMySqlDatetime(new Date(Date.now() - days * 86400000));
}

/** Idempotently seeds initial catalog, accounts, promos, orders, and messages into MySQL. */
export async function seedDatabase(): Promise<void> {
  await runMigrations();

  const row = await queryOne<{ count: number }>('SELECT COUNT(*) as count FROM products');
  if (row && row.count > 0) {
    return;
  }

  await runInTransaction(async () => {
    await executeSql(
      'INSERT INTO users (id, name, email, phone, password_hash, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [1, 'Alex Morgan', 'alex@example.com', '+1 (415) 555-0142', bcrypt.hashSync('123456', 10), daysAgoMysql(12), daysAgoMysql(12), daysAgoMysql(12)]
    );
    await executeSql(
      `INSERT INTO user_addresses
       (id, user_id, label, recipient, phone, address, city, region, postal_code, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        1, 1, 'Home Studio', 'Alex Morgan', '+1 (415) 555-0142',
        '742 Evergreen Terrace, Suite 4B', 'San Francisco', 'California', '94107', 1, daysAgoMysql(12), daysAgoMysql(12),
      ]
    );

    await executeSql(
      'INSERT INTO users (id, name, email, phone, password_hash, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [2, 'Jamie Lin', 'jamie@example.com', '+1 (212) 555-0199', bcrypt.hashSync('123456', 10), daysAgoMysql(6), daysAgoMysql(6), daysAgoMysql(6)]
    );
    await executeSql(
      `INSERT INTO user_addresses
       (id, user_id, label, recipient, phone, address, city, region, postal_code, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        2, 2, 'Office', 'Jamie Lin', '+1 (212) 555-0199',
        '101 Tech Park Ave, Floor 8', 'New York', 'New York', '10013', 1, daysAgoMysql(6), daysAgoMysql(6),
      ]
    );

    await executeSql(
      "INSERT INTO admins (id, name, email, password_hash, role, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'super_admin', 'active', ?, ?)",
      [1, 'shine', 'shine@gmail.com', bcrypt.hashSync('123', 10), daysAgoMysql(30), daysAgoMysql(30)]
    );

    for (const promo of DEFAULT_PROMO_CODES) {
      await executeSql(
        'INSERT INTO promo_codes (code, type, value, min_subtotal, label, active) VALUES (?, ?, ?, ?, ?, 1)',
        [promo.code, promo.type, promo.value, promo.minSubtotal, promo.label]
      );
    }

    const seedProducts = [
      {
        id: 1,
        name: 'Alienware X14 R2',
        slug: 'alienware-x14-r2',
        category: 'Gaming',
        brand: 'Alienware',
        price: 1899,
        originalPrice: 2199,
        rating: 4.9,
        reviewCount: 1,
        salesCount: 84,
        description:
          'Ultra-thin 14-inch anodized aluminum gaming machine engineered with Cryo-tech thermal cooling, high-refresh QHD+ display, and desktop-class GeForce RTX graphics.',
        specs: {
          processor: 'Intel Core i7-13620H (10-Core, up to 4.9GHz)',
          memory: '16GB LPDDR5 4800MHz',
          storage: '1TB PCIe NVMe M.2 SSD',
          display: '14.0" QHD+ (2560 x 1600) 165Hz, 3ms, G-SYNC',
          graphics: 'NVIDIA GeForce RTX 4060 8GB GDDR6',
          weight: '1.91 kg (4.22 lbs)',
        },
        img_name: 'Alienware.png',
        gallery: [
          '/images/img/dell/Alienware/Alienware.png',
          '/images/img/dell/Alienware/Alienware_1.png',
          '/images/img/dell/Alienware/Alienware_2.png',
          '/images/img/dell/Alienware/Alienware_3.png',
          '/images/img/dell/Alienware/Alienware_4.png',
          '/images/img/dell/Alienware/Alienware_5.png',
        ],
        isBestSeller: 1,
        isNewArrival: 0,
        isTrending: 1,
        isRecommended: 1,
        createdAt: daysAgoMysql(8),
      },
      {
        id: 2,
        name: 'XPS 14 OLED',
        slug: 'xps-14-oled',
        category: 'Ultrabooks',
        brand: 'XPS',
        price: 1599,
        originalPrice: 1799,
        rating: 4.9,
        reviewCount: 1,
        salesCount: 112,
        description:
          'CNC-machined aluminum and Gorilla Glass 3 seamlessly crafted around a 3.2K InfinityEdge OLED touch display for creators and executives on the move.',
        specs: {
          processor: 'Intel Core Ultra 7 155H (16-Core, up to 4.8GHz)',
          memory: '32GB LPDDR5x 6400MHz',
          storage: '1TB PCIe 4.0 NVMe SSD',
          display: '14.5" 3.2K (3200 x 2000) OLED Touch 120Hz',
          graphics: 'NVIDIA GeForce RTX 4050 6GB GDDR6',
          weight: '1.68 kg (3.70 lbs)',
        },
        img_name: 'notebook_xps.png',
        gallery: [
          '/images/img/dell/xps14/notebook-xps14_1.png',
          '/images/img/dell/xps14/notebook-xps14_2.png',
          '/images/img/dell/xps14/notebook-xps14_3.png',
          '/images/img/dell/xps14/notebook-xps14_4.png',
        ],
        isBestSeller: 1,
        isNewArrival: 1,
        isTrending: 1,
        isRecommended: 1,
        createdAt: daysAgoMysql(1),
      },
      {
        id: 3,
        name: 'Latitude 5540 Pro',
        slug: 'latitude-5540-pro',
        category: 'Business',
        brand: 'Latitude',
        price: 1250,
        originalPrice: null,
        rating: 4.8,
        reviewCount: 1,
        salesCount: 93,
        description:
          'Enterprise-ready 15.6-inch workstation built with Intel vPro security, intelligent dual-fan cooling, and ExpressCharge fast power delivery.',
        specs: {
          processor: 'Intel Core i7-1365U vPro (10-Core, up to 5.2GHz)',
          memory: '16GB DDR4 3200MHz',
          storage: '512GB M.2 PCIe NVMe SSD',
          display: '15.6" FHD (1920 x 1080) IPS Anti-Glare, 250 nits',
          graphics: 'Intel Iris Xe Graphics',
          weight: '1.61 kg (3.55 lbs)',
        },
        img_name: 'notebook_5540.png',
        gallery: [
          '/images/img/dell/Latitude_5540/notebook_5540.png',
          '/images/img/dell/Latitude_5540/notebook_5540_1.png',
          '/images/img/dell/Latitude_5540/notebook_5540_2.png',
          '/images/img/dell/Latitude_5540/notebook_5540_3.png',
          '/images/img/dell/Latitude_5540/notebook_5540_4.png',
          '/images/img/dell/Latitude_5540/notebook_5540_5.png',
        ],
        isBestSeller: 1,
        isNewArrival: 0,
        isTrending: 0,
        isRecommended: 1,
        createdAt: daysAgoMysql(5),
      },
      {
        id: 4,
        name: 'Inspiron 16 Plus',
        slug: 'inspiron-16-plus',
        category: 'Everyday',
        brand: 'Inspiron',
        price: 950,
        originalPrice: 1099,
        rating: 4.7,
        reviewCount: 0,
        salesCount: 64,
        description:
          'Expansive 16:10 2.5K canvas with ComfortView Plus low blue-light technology and a spacious tactile keyboard tailored for studio multitasking.',
        specs: {
          processor: 'Intel Core Ultra 7 155H (16-Core)',
          memory: '16GB DDR5 5600MHz',
          storage: '1TB PCIe NVMe SSD',
          display: '16.0" 2.5K (2560 x 1600) 120Hz Anti-Glare',
          graphics: 'Intel Arc Graphics',
          weight: '1.87 kg (4.12 lbs)',
        },
        img_name: 'Inspiron16.png',
        gallery: [
          '/images/img/dell/Inspiron_16/Inspiron16.png',
          '/images/img/dell/Inspiron_16/Inspiron16_1.png',
          '/images/img/dell/Inspiron_16/Inspiron16_2.png',
          '/images/img/dell/Inspiron_16/Inspiron16_3.png',
          '/images/img/dell/Inspiron_16/Inspiron16_4.png',
        ],
        isBestSeller: 0,
        isNewArrival: 1,
        isTrending: 1,
        isRecommended: 0,
        createdAt: daysAgoMysql(4),
      },
      {
        id: 5,
        name: 'Inspiron 14 Plus',
        slug: 'inspiron-14-plus',
        category: 'Everyday',
        brand: 'Inspiron',
        price: 899,
        originalPrice: 999,
        rating: 4.6,
        reviewCount: 0,
        salesCount: 51,
        description:
          'Compact 14-inch aluminum chassis combining high-wattage H-series performance with whisper-quiet acoustics and all-day battery longevity.',
        specs: {
          processor: 'Intel Core i7-13700H (14-Core, up to 5.0GHz)',
          memory: '16GB LPDDR5 4800MHz',
          storage: '1TB PCIe NVMe SSD',
          display: '14.0" 2.2K (2240 x 1400) Anti-Glare 300 nits',
          graphics: 'Intel Iris Xe Graphics',
          weight: '1.66 kg (3.66 lbs)',
        },
        img_name: 'notebook_inspiron.png',
        gallery: [
          '/images/img/dell/inspiron_14_plus/notebook-inspiron.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron1.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron2.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron3.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron4.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron5.png',
        ],
        isBestSeller: 0,
        isNewArrival: 1,
        isTrending: 1,
        isRecommended: 1,
        createdAt: daysAgoMysql(3),
      },
      {
        id: 6,
        name: 'Latitude 3540 Essential',
        slug: 'latitude-3540-essential',
        category: 'Business',
        brand: 'Latitude',
        price: 799,
        originalPrice: 879,
        rating: 4.5,
        reviewCount: 0,
        salesCount: 48,
        description:
          'Dependable daily business notebook featuring Wi-Fi 6E, physical webcam privacy shutter, and full-size I/O connectivity without dongles.',
        specs: {
          processor: 'Intel Core i5-1335U (10-Core, up to 4.6GHz)',
          memory: '16GB DDR4 3200MHz',
          storage: '512GB M.2 PCIe NVMe SSD',
          display: '15.6" FHD (1920 x 1080) IPS 250 nits',
          graphics: 'Intel Iris Xe Graphics',
          weight: '1.81 kg (3.99 lbs)',
        },
        img_name: 'notebook_latitude15.png',
        gallery: [
          '/images/img/dell/Latitude_3540/notebook-latitude15.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_1.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_2.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_3.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_4.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_5.png',
        ],
        isBestSeller: 0,
        isNewArrival: 0,
        isTrending: 0,
        isRecommended: 1,
        createdAt: daysAgoMysql(6),
      },
      {
        id: 7,
        name: 'XPS 15 Studio Edition',
        slug: 'xps-15-studio-edition',
        category: 'Ultrabooks',
        brand: 'XPS',
        price: 1949,
        originalPrice: 2149,
        rating: 4.9,
        reviewCount: 1,
        salesCount: 97,
        description:
          'Flagship carbon-fiber palm rest and 3.5K OLED InfinityEdge display engineered for 4K timeline editing, 3D rendering, and studio color grading.',
        specs: {
          processor: 'Intel Core i9-13900H (14-Core, up to 5.4GHz)',
          memory: '32GB DDR5 4800MHz',
          storage: '1TB PCIe 4.0 NVMe SSD',
          display: '15.6" 3.5K (3456 x 2160) OLED Touch 400 nits',
          graphics: 'NVIDIA GeForce RTX 4070 8GB GDDR6',
          weight: '1.92 kg (4.23 lbs)',
        },
        img_name: 'xps/notebook-xps.png',
        gallery: [
          '/images/img/dell/xps/notebook-xps.png',
          '/images/img/dell/xps/notebook-xps1.png',
          '/images/img/dell/xps/notebook-xps2.png',
          '/images/img/dell/xps/notebook-xps3.png',
          '/images/img/dell/xps/notebook-xps4.png',
          '/images/img/dell/xps/notebook-xps5.png',
        ],
        isBestSeller: 1,
        isNewArrival: 0,
        isTrending: 1,
        isRecommended: 1,
        createdAt: daysAgoMysql(2),
      },
      {
        id: 8,
        name: 'Alienware M18 R2',
        slug: 'alienware-m18-r2',
        category: 'Gaming',
        brand: 'Alienware',
        price: 2599,
        originalPrice: 2899,
        rating: 4.8,
        reviewCount: 0,
        salesCount: 39,
        description:
          'Uncompromising 18-inch desktop replacement featuring Element 31 vapor-chamber cooling, mechanical CherryMX low-profile keys, and RTX 4080 power.',
        specs: {
          processor: 'Intel Core i9-14900HX (24-Core, up to 5.8GHz)',
          memory: '32GB DDR5 5600MHz',
          storage: '2TB RAID0 NVMe SSD',
          display: '18.0" QHD+ (2560 x 1600) 165Hz, 3ms, 100% DCI-P3',
          graphics: 'NVIDIA GeForce RTX 4080 12GB GDDR6',
          weight: '4.04 kg (8.90 lbs)',
        },
        img_name: 'Alienware_m18/Alienware_m18_1.png',
        gallery: [
          '/images/img/dell/Alienware_m18/Alienware_m18_1.png',
          '/images/img/dell/Alienware_m18/Alienware_m18_2.png',
          '/images/img/dell/Alienware_m18/Alienware_m18_3.png',
          '/images/img/dell/Alienware_m18/Alienware_m18_4.png',
        ],
        isBestSeller: 0,
        isNewArrival: 1,
        isTrending: 1,
        isRecommended: 0,
        createdAt: daysAgoMysql(0),
      },
    ];

    for (const p of seedProducts) {
      await executeSql(
        `INSERT INTO products (
          id, name, slug, category, brand, price, original_price, rating, review_count, sales_count,
          description, spec_processor, spec_memory, spec_storage, spec_display, spec_graphics, spec_weight,
          img_name, is_best_seller, is_new_arrival, is_trending, is_recommended, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.name,
          p.slug,
          p.category,
          p.brand,
          p.price,
          p.originalPrice,
          p.rating,
          p.reviewCount,
          p.salesCount,
          p.description,
          p.specs.processor,
          p.specs.memory,
          p.specs.storage,
          p.specs.display,
          p.specs.graphics,
          p.specs.weight,
          p.img_name,
          p.isBestSeller,
          p.isNewArrival,
          p.isTrending,
          p.isRecommended,
          p.createdAt,
        ]
      );
      for (let idx = 0; idx < p.gallery.length; idx++) {
        await executeSql(
          'INSERT INTO product_gallery (product_id, image_url, sort_order) VALUES (?, ?, ?)',
          [p.id, p.gallery[idx], idx]
        );
      }
    }

    const seedVariants = [
      { id: 1, product_id: 1, color: 'Lunar Light', hex: '#E5E7EB', stock_qty: 6, days: 8 },
      { id: 2, product_id: 1, color: 'Dark Side of the Moon', hex: '#1F2937', stock_qty: 4, days: 8 },
      { id: 3, product_id: 2, color: 'Platinum Silver', hex: '#D1D5DB', stock_qty: 5, days: 1 },
      { id: 4, product_id: 2, color: 'Graphite', hex: '#374151', stock_qty: 3, days: 1 },
      { id: 5, product_id: 3, color: 'Titan Gray', hex: '#6B7280', stock_qty: 12, days: 5 },
      { id: 6, product_id: 4, color: 'Platinum Silver', hex: '#D1D5DB', stock_qty: 10, days: 4 },
      { id: 7, product_id: 4, color: 'Midnight Blue', hex: '#1E3A8A', stock_qty: 5, days: 4 },
      { id: 8, product_id: 5, color: 'Ice Blue', hex: '#93C5FD', stock_qty: 14, days: 3 },
      { id: 9, product_id: 5, color: 'Silver', hex: '#E5E7EB', stock_qty: 6, days: 3 },
      { id: 10, product_id: 6, color: 'Graphite', hex: '#4B5563', stock_qty: 18, days: 6 },
      { id: 11, product_id: 7, color: 'CNC Silver', hex: '#D1D5DB', stock_qty: 6, days: 2 },
      { id: 12, product_id: 7, color: 'Obsidian Black', hex: '#111827', stock_qty: 3, days: 2 },
      { id: 13, product_id: 8, color: 'Dark Metallic Moon', hex: '#1F2937', stock_qty: 7, days: 0 },
    ];
    for (const v of seedVariants) {
      await executeSql(
        'INSERT INTO product_variants (id, product_id, color, hex, stock_qty, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [v.id, v.product_id, v.color, v.hex, v.stock_qty, daysAgoMysql(v.days)]
      );
    }

    const seedReviews = [
      {
        id: 1,
        product_id: 1,
        author: 'Marcus Vance',
        rating: 5,
        title: 'Silent under load, effortless 165Hz clarity',
        comment:
          'Fits inside a minimalist 14-inch sleeve yet handles Unreal Engine builds and AAA titles smoothly without fan whine.',
        verified: 1,
        days: 5,
      },
      {
        id: 2,
        product_id: 2,
        author: 'Elena Rostova',
        rating: 5,
        title: 'The OLED panel is extraordinary for grading',
        comment:
          'Zero-flex unibody chassis, crisp haptic trackpad, and accurate P3 color right out of the box.',
        verified: 1,
        days: 2,
      },
      {
        id: 3,
        product_id: 3,
        author: 'David Chen',
        rating: 5,
        title: 'Rock-solid fleet standard',
        comment:
          'Full Ethernet, HDMI, and dual Thunderbolt ports mean our engineering team leaves dongles at home.',
        verified: 1,
        days: 4,
      },
      {
        id: 4,
        product_id: 7,
        author: 'Sofia Alvarez',
        rating: 5,
        title: 'Workstation power in an ultrabook silhouette',
        comment:
          'Exports 4K ProRes timelines twice as fast as my previous workstation while staying cool on a desk.',
        verified: 1,
        days: 1,
      },
    ];
    for (const r of seedReviews) {
      await executeSql(
        `INSERT INTO product_reviews (id, product_id, user_id, author, rating, title, comment, verified, created_at)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
        [r.id, r.product_id, r.author, r.rating, r.title, r.comment, r.verified, daysAgoMysql(r.days)]
      );
    }

    const insertOrderSql = `
      INSERT INTO orders (
        id, order_code, user_id, owner_key, idempotency_key,
        customer_name, customer_email, phone_number, address, city, region, postal_code,
        delivery_method, shipping_cost, subtotal, discount_amount, tax_amount, total_amount, promo_code,
        order_status, payment_method, payment_status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const insertOrderItemSql = `
      INSERT INTO order_items (
        id, order_pk, order_code, product_id, variant_id, product_name, unit_price, color, qty, img_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    await executeSql(insertOrderSql, [
      1, 'ORD-1001', 1, 'user:1',
      'Alex Morgan', 'alex@example.com', '+1 (415) 555-0142',
      '742 Evergreen Terrace, Suite 4B', 'San Francisco', 'California', '94107',
      'standard', 0, 1899, 0, 95, 1994, null,
      'delivered', 'Cash On Delivery', 'verified', daysAgoMysql(4), daysAgoMysql(2),
    ]);
    await executeSql(insertOrderItemSql, [
      1, 1, 'ORD-1001', 1, 1, 'Alienware X14 R2', 1899, 'Lunar Light', 1, 'Alienware.png', daysAgoMysql(4),
    ]);

    await executeSql(insertOrderSql, [
      2, 'ORD-1002', 2, 'user:2',
      'Jamie Lin', 'jamie@example.com', '+1 (212) 555-0199',
      '101 Tech Park Ave, Floor 8', 'New York', 'New York', '10013',
      'express', 29, 2500, 250, 113, 2392, 'STUDIO10',
      'shipped', 'Card Verification', 'verified', daysAgoMysql(2), daysAgoMysql(1),
    ]);
    await executeSql(insertOrderItemSql, [
      2, 2, 'ORD-1002', 3, 5, 'Latitude 5540 Pro', 1250, 'Titan Gray', 2, 'notebook_5540.png', daysAgoMysql(2),
    ]);

    await executeSql(insertOrderSql, [
      3, 'ORD-1003', 1, 'user:1',
      'Alex Morgan', 'alex@example.com', '+1 (415) 555-0142',
      '742 Evergreen Terrace, Suite 4B', 'San Francisco', 'California', '94107',
      'standard', 0, 1599, 0, 80, 1679, null,
      'pending', 'Bank Transfer', 'awaiting_transfer', daysAgoMysql(0), daysAgoMysql(0),
    ]);
    await executeSql(insertOrderItemSql, [
      3, 3, 'ORD-1003', 2, 3, 'XPS 14 OLED', 1599, 'Platinum Silver', 1, 'notebook_xps.png', daysAgoMysql(0),
    ]);

    await executeSql(
      `INSERT INTO support_messages (id, user_id, sender_name, sender_email, subject, msg, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        1, 1, 'Alex Morgan', 'alex@example.com', 'International Warranty Coverage',
        'Do you offer international ProSupport warranty coverage on the Alienware X14 R2?',
        daysAgoMysql(1),
      ]
    );
  });
}

const isEntryPoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntryPoint) {
  seedDatabase()
    .then(async () => {
      console.log(
        `MySQL database migrated and seeded (${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database})`
      );
      await closePool();
    })
    .catch(async (err) => {
      console.error('Failed to migrate/seed MySQL database:', err);
      await closePool();
      process.exit(1);
    });
}
