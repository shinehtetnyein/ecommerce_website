import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { prisma, disconnectDatabase } from '../src/config/database.js';
import { DB_CONFIG } from '../src/config/env.js';
import { DEFAULT_PROMO_CODES } from '../src/shared/constants/index.js';

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86400000);
}

/** Idempotently seeds initial catalog, accounts, promos, orders, and messages via Prisma. */
export async function seedDatabase(): Promise<void> {
  const existingProducts = await prisma.product.count();
  if (existingProducts > 0) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.createMany({
      data: [
        {
          id: 1,
          name: 'Alex Morgan',
          email: 'alex@example.com',
          phone: '+1 (415) 555-0142',
          passwordHash: bcrypt.hashSync('123456', 10),
          role: 'customer',
          status: 'active',
          emailVerifiedAt: daysAgo(12),
          createdAt: daysAgo(12),
          updatedAt: daysAgo(12),
        },
        {
          id: 2,
          name: 'Jamie Lin',
          email: 'jamie@example.com',
          phone: '+1 (212) 555-0199',
          passwordHash: bcrypt.hashSync('123456', 10),
          role: 'customer',
          status: 'active',
          emailVerifiedAt: daysAgo(6),
          createdAt: daysAgo(6),
          updatedAt: daysAgo(6),
        },
      ],
      skipDuplicates: true,
    });

    await tx.userAddress.createMany({
      data: [
        {
          id: 1,
          userId: 1,
          label: 'Home Studio',
          recipient: 'Alex Morgan',
          phone: '+1 (415) 555-0142',
          address: '742 Evergreen Terrace, Suite 4B',
          city: 'San Francisco',
          region: 'California',
          postalCode: '94107',
          isDefault: true,
          createdAt: daysAgo(12),
          updatedAt: daysAgo(12),
        },
        {
          id: 2,
          userId: 2,
          label: 'Office',
          recipient: 'Jamie Lin',
          phone: '+1 (212) 555-0199',
          address: '101 Tech Park Ave, Floor 8',
          city: 'New York',
          region: 'New York',
          postalCode: '10013',
          isDefault: true,
          createdAt: daysAgo(6),
          updatedAt: daysAgo(6),
        },
      ],
      skipDuplicates: true,
    });

    await tx.admin.createMany({
      data: [
        {
          id: 1,
          name: 'shine',
          email: 'shine@gmail.com',
          passwordHash: bcrypt.hashSync('123', 10),
          role: 'super_admin',
          status: 'active',
          createdAt: daysAgo(30),
          updatedAt: daysAgo(30),
        },
      ],
      skipDuplicates: true,
    });

    await tx.promoCode.createMany({
      data: DEFAULT_PROMO_CODES.map((promo) => ({
        code: promo.code,
        type: promo.type,
        value: promo.value,
        minSubtotal: promo.minSubtotal,
        label: promo.label,
        active: true,
      })),
      skipDuplicates: true,
    });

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
        specProcessor: 'Intel Core i7-13620H (10-Core, up to 4.9GHz)',
        specMemory: '16GB LPDDR5 4800MHz',
        specStorage: '1TB PCIe NVMe M.2 SSD',
        specDisplay: '14.0" QHD+ (2560 x 1600) 165Hz, 3ms, G-SYNC',
        specGraphics: 'NVIDIA GeForce RTX 4060 8GB GDDR6',
        specWeight: '1.91 kg (4.22 lbs)',
        imgName: 'Alienware.png',
        gallery: [
          '/images/img/dell/Alienware/Alienware.png',
          '/images/img/dell/Alienware/Alienware_1.png',
          '/images/img/dell/Alienware/Alienware_2.png',
          '/images/img/dell/Alienware/Alienware_3.png',
          '/images/img/dell/Alienware/Alienware_4.png',
          '/images/img/dell/Alienware/Alienware_5.png',
        ],
        isBestSeller: true,
        isNewArrival: false,
        isTrending: true,
        isRecommended: true,
        createdAt: daysAgo(8),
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
        specProcessor: 'Intel Core Ultra 7 155H (16-Core, up to 4.8GHz)',
        specMemory: '32GB LPDDR5x 6400MHz',
        specStorage: '1TB PCIe 4.0 NVMe SSD',
        specDisplay: '14.5" 3.2K (3200 x 2000) OLED Touch 120Hz',
        specGraphics: 'NVIDIA GeForce RTX 4050 6GB GDDR6',
        specWeight: '1.68 kg (3.70 lbs)',
        imgName: 'notebook_xps.png',
        gallery: [
          '/images/img/dell/xps14/notebook-xps14_1.png',
          '/images/img/dell/xps14/notebook-xps14_2.png',
          '/images/img/dell/xps14/notebook-xps14_3.png',
          '/images/img/dell/xps14/notebook-xps14_4.png',
        ],
        isBestSeller: true,
        isNewArrival: true,
        isTrending: true,
        isRecommended: true,
        createdAt: daysAgo(1),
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
        specProcessor: 'Intel Core i7-1365U vPro (10-Core, up to 5.2GHz)',
        specMemory: '16GB DDR4 3200MHz',
        specStorage: '512GB M.2 PCIe NVMe SSD',
        specDisplay: '15.6" FHD (1920 x 1080) IPS Anti-Glare, 250 nits',
        specGraphics: 'Intel Iris Xe Graphics',
        specWeight: '1.61 kg (3.55 lbs)',
        imgName: 'notebook_5540.png',
        gallery: [
          '/images/img/dell/Latitude_5540/notebook_5540.png',
          '/images/img/dell/Latitude_5540/notebook_5540_1.png',
          '/images/img/dell/Latitude_5540/notebook_5540_2.png',
          '/images/img/dell/Latitude_5540/notebook_5540_3.png',
          '/images/img/dell/Latitude_5540/notebook_5540_4.png',
          '/images/img/dell/Latitude_5540/notebook_5540_5.png',
        ],
        isBestSeller: true,
        isNewArrival: false,
        isTrending: false,
        isRecommended: true,
        createdAt: daysAgo(5),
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
        specProcessor: 'Intel Core Ultra 7 155H (16-Core)',
        specMemory: '16GB DDR5 5600MHz',
        specStorage: '1TB PCIe NVMe SSD',
        specDisplay: '16.0" 2.5K (2560 x 1600) 120Hz Anti-Glare',
        specGraphics: 'Intel Arc Graphics',
        specWeight: '1.87 kg (4.12 lbs)',
        imgName: 'Inspiron16.png',
        gallery: [
          '/images/img/dell/Inspiron_16/Inspiron16.png',
          '/images/img/dell/Inspiron_16/Inspiron16_1.png',
          '/images/img/dell/Inspiron_16/Inspiron16_2.png',
          '/images/img/dell/Inspiron_16/Inspiron16_3.png',
          '/images/img/dell/Inspiron_16/Inspiron16_4.png',
        ],
        isBestSeller: false,
        isNewArrival: true,
        isTrending: true,
        isRecommended: false,
        createdAt: daysAgo(4),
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
        specProcessor: 'Intel Core i7-13700H (14-Core, up to 5.0GHz)',
        specMemory: '16GB LPDDR5 4800MHz',
        specStorage: '1TB PCIe NVMe SSD',
        specDisplay: '14.0" 2.2K (2240 x 1400) Anti-Glare 300 nits',
        specGraphics: 'Intel Iris Xe Graphics',
        specWeight: '1.66 kg (3.66 lbs)',
        imgName: 'notebook_inspiron.png',
        gallery: [
          '/images/img/dell/inspiron_14_plus/notebook-inspiron.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron1.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron2.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron3.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron4.png',
          '/images/img/dell/inspiron_14_plus/notebook-inspiron5.png',
        ],
        isBestSeller: false,
        isNewArrival: true,
        isTrending: true,
        isRecommended: true,
        createdAt: daysAgo(3),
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
        specProcessor: 'Intel Core i5-1335U (10-Core, up to 4.6GHz)',
        specMemory: '16GB DDR4 3200MHz',
        specStorage: '512GB M.2 PCIe NVMe SSD',
        specDisplay: '15.6" FHD (1920 x 1080) IPS 250 nits',
        specGraphics: 'Intel Iris Xe Graphics',
        specWeight: '1.81 kg (3.99 lbs)',
        imgName: 'notebook_latitude15.png',
        gallery: [
          '/images/img/dell/Latitude_3540/notebook-latitude15.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_1.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_2.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_3.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_4.png',
          '/images/img/dell/Latitude_3540/notebook-latitude15_5.png',
        ],
        isBestSeller: false,
        isNewArrival: false,
        isTrending: false,
        isRecommended: true,
        createdAt: daysAgo(6),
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
        specProcessor: 'Intel Core i9-13900H (14-Core, up to 5.4GHz)',
        specMemory: '32GB DDR5 4800MHz',
        specStorage: '1TB PCIe 4.0 NVMe SSD',
        specDisplay: '15.6" 3.5K (3456 x 2160) OLED Touch 400 nits',
        specGraphics: 'NVIDIA GeForce RTX 4070 8GB GDDR6',
        specWeight: '1.92 kg (4.23 lbs)',
        imgName: 'xps/notebook-xps.png',
        gallery: [
          '/images/img/dell/xps/notebook-xps.png',
          '/images/img/dell/xps/notebook-xps1.png',
          '/images/img/dell/xps/notebook-xps2.png',
          '/images/img/dell/xps/notebook-xps3.png',
          '/images/img/dell/xps/notebook-xps4.png',
          '/images/img/dell/xps/notebook-xps5.png',
        ],
        isBestSeller: true,
        isNewArrival: false,
        isTrending: true,
        isRecommended: true,
        createdAt: daysAgo(2),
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
        specProcessor: 'Intel Core i9-14900HX (24-Core, up to 5.8GHz)',
        specMemory: '32GB DDR5 5600MHz',
        specStorage: '2TB RAID0 NVMe SSD',
        specDisplay: '18.0" QHD+ (2560 x 1600) 165Hz, 3ms, 100% DCI-P3',
        specGraphics: 'NVIDIA GeForce RTX 4080 12GB GDDR6',
        specWeight: '4.04 kg (8.90 lbs)',
        imgName: 'Alienware_m18/Alienware_m18_1.png',
        gallery: [
          '/images/img/dell/Alienware_m18/Alienware_m18_1.png',
          '/images/img/dell/Alienware_m18/Alienware_m18_2.png',
          '/images/img/dell/Alienware_m18/Alienware_m18_3.png',
          '/images/img/dell/Alienware_m18/Alienware_m18_4.png',
        ],
        isBestSeller: false,
        isNewArrival: true,
        isTrending: true,
        isRecommended: false,
        createdAt: daysAgo(0),
      },
    ];

    for (const p of seedProducts) {
      const { gallery, ...productData } = p;
      await tx.product.create({
        data: {
          ...productData,
          updatedAt: p.createdAt,
          gallery: {
            create: gallery.map((imageUrl, sortOrder) => ({ imageUrl, sortOrder })),
          },
        },
      });
    }

    await tx.productVariant.createMany({
      data: [
        { id: 1, productId: 1, color: 'Lunar Light', hex: '#E5E7EB', stockQty: 6, createdAt: daysAgo(8), updatedAt: daysAgo(8) },
        { id: 2, productId: 1, color: 'Dark Side of the Moon', hex: '#1F2937', stockQty: 4, createdAt: daysAgo(8), updatedAt: daysAgo(8) },
        { id: 3, productId: 2, color: 'Platinum Silver', hex: '#D1D5DB', stockQty: 5, createdAt: daysAgo(1), updatedAt: daysAgo(1) },
        { id: 4, productId: 2, color: 'Graphite', hex: '#374151', stockQty: 3, createdAt: daysAgo(1), updatedAt: daysAgo(1) },
        { id: 5, productId: 3, color: 'Titan Gray', hex: '#6B7280', stockQty: 12, createdAt: daysAgo(5), updatedAt: daysAgo(5) },
        { id: 6, productId: 4, color: 'Platinum Silver', hex: '#D1D5DB', stockQty: 10, createdAt: daysAgo(4), updatedAt: daysAgo(4) },
        { id: 7, productId: 4, color: 'Midnight Blue', hex: '#1E3A8A', stockQty: 5, createdAt: daysAgo(4), updatedAt: daysAgo(4) },
        { id: 8, productId: 5, color: 'Ice Blue', hex: '#93C5FD', stockQty: 14, createdAt: daysAgo(3), updatedAt: daysAgo(3) },
        { id: 9, productId: 5, color: 'Silver', hex: '#E5E7EB', stockQty: 6, createdAt: daysAgo(3), updatedAt: daysAgo(3) },
        { id: 10, productId: 6, color: 'Graphite', hex: '#4B5563', stockQty: 18, createdAt: daysAgo(6), updatedAt: daysAgo(6) },
        { id: 11, productId: 7, color: 'CNC Silver', hex: '#D1D5DB', stockQty: 6, createdAt: daysAgo(2), updatedAt: daysAgo(2) },
        { id: 12, productId: 7, color: 'Obsidian Black', hex: '#111827', stockQty: 3, createdAt: daysAgo(2), updatedAt: daysAgo(2) },
        { id: 13, productId: 8, color: 'Dark Metallic Moon', hex: '#1F2937', stockQty: 7, createdAt: daysAgo(0), updatedAt: daysAgo(0) },
      ],
      skipDuplicates: true,
    });

    await tx.productReview.createMany({
      data: [
        {
          id: 1,
          productId: 1,
          author: 'Marcus Vance',
          rating: 5,
          title: 'Silent under load, effortless 165Hz clarity',
          comment:
            'Fits inside a minimalist 14-inch sleeve yet handles Unreal Engine builds and AAA titles smoothly without fan whine.',
          verified: true,
          createdAt: daysAgo(5),
        },
        {
          id: 2,
          productId: 2,
          author: 'Elena Rostova',
          rating: 5,
          title: 'The OLED panel is extraordinary for grading',
          comment:
            'Zero-flex unibody chassis, crisp haptic trackpad, and accurate P3 color right out of the box.',
          verified: true,
          createdAt: daysAgo(2),
        },
        {
          id: 3,
          productId: 3,
          author: 'David Chen',
          rating: 5,
          title: 'Rock-solid fleet standard',
          comment:
            'Full Ethernet, HDMI, and dual Thunderbolt ports mean our engineering team leaves dongles at home.',
          verified: true,
          createdAt: daysAgo(4),
        },
        {
          id: 4,
          productId: 7,
          author: 'Sofia Alvarez',
          rating: 5,
          title: 'Workstation power in an ultrabook silhouette',
          comment:
            'Exports 4K ProRes timelines twice as fast as my previous workstation while staying cool on a desk.',
          verified: true,
          createdAt: daysAgo(1),
        },
      ],
      skipDuplicates: true,
    });

    await tx.order.create({
      data: {
        id: 1,
        orderCode: 'ORD-1001',
        userId: 1,
        ownerKey: 'user:1',
        customerName: 'Alex Morgan',
        customerEmail: 'alex@example.com',
        phoneNumber: '+1 (415) 555-0142',
        address: '742 Evergreen Terrace, Suite 4B',
        city: 'San Francisco',
        region: 'California',
        postalCode: '94107',
        deliveryMethod: 'standard',
        shippingCost: 0,
        subtotal: 1899,
        discountAmount: 0,
        taxAmount: 95,
        totalAmount: 1994,
        promoCode: null,
        orderStatus: 'delivered',
        paymentMethod: 'CASH_ON_DELIVERY',
        paymentStatus: 'verified',
        createdAt: daysAgo(4),
        updatedAt: daysAgo(2),
        items: {
          create: {
            id: 1,
            orderCode: 'ORD-1001',
            productId: 1,
            variantId: 1,
            productName: 'Alienware X14 R2',
            unitPrice: 1899,
            color: 'Lunar Light',
            qty: 1,
            imgName: 'Alienware.png',
            createdAt: daysAgo(4),
          },
        },
      },
    });

    await tx.order.create({
      data: {
        id: 2,
        orderCode: 'ORD-1002',
        userId: 2,
        ownerKey: 'user:2',
        customerName: 'Jamie Lin',
        customerEmail: 'jamie@example.com',
        phoneNumber: '+1 (212) 555-0199',
        address: '101 Tech Park Ave, Floor 8',
        city: 'New York',
        region: 'New York',
        postalCode: '10013',
        deliveryMethod: 'express',
        shippingCost: 29,
        subtotal: 2500,
        discountAmount: 250,
        taxAmount: 113,
        totalAmount: 2392,
        promoCode: 'STUDIO10',
        orderStatus: 'shipped',
        paymentMethod: 'CARD_VERIFICATION',
        paymentStatus: 'verified',
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
        items: {
          create: {
            id: 2,
            orderCode: 'ORD-1002',
            productId: 3,
            variantId: 5,
            productName: 'Latitude 5540 Pro',
            unitPrice: 1250,
            color: 'Titan Gray',
            qty: 2,
            imgName: 'notebook_5540.png',
            createdAt: daysAgo(2),
          },
        },
      },
    });

    await tx.order.create({
      data: {
        id: 3,
        orderCode: 'ORD-1003',
        userId: 1,
        ownerKey: 'user:1',
        customerName: 'Alex Morgan',
        customerEmail: 'alex@example.com',
        phoneNumber: '+1 (415) 555-0142',
        address: '742 Evergreen Terrace, Suite 4B',
        city: 'San Francisco',
        region: 'California',
        postalCode: '94107',
        deliveryMethod: 'standard',
        shippingCost: 0,
        subtotal: 1599,
        discountAmount: 0,
        taxAmount: 80,
        totalAmount: 1679,
        promoCode: null,
        orderStatus: 'pending',
        paymentMethod: 'BANK_TRANSFER',
        paymentStatus: 'awaiting_transfer',
        createdAt: daysAgo(0),
        updatedAt: daysAgo(0),
        items: {
          create: {
            id: 3,
            orderCode: 'ORD-1003',
            productId: 2,
            variantId: 3,
            productName: 'XPS 14 OLED',
            unitPrice: 1599,
            color: 'Platinum Silver',
            qty: 1,
            imgName: 'notebook_xps.png',
            createdAt: daysAgo(0),
          },
        },
      },
    });

    await tx.supportMessage.createMany({
      data: [
        {
          id: 1,
          userId: 1,
          senderName: 'Alex Morgan',
          senderEmail: 'alex@example.com',
          subject: 'International Warranty Coverage',
          msg: 'Do you offer international ProSupport warranty coverage on the Alienware X14 R2?',
          createdAt: daysAgo(1),
          updatedAt: daysAgo(1),
        },
      ],
      skipDuplicates: true,
    });
  });
}

const isEntryPoint =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntryPoint) {
  seedDatabase()
    .then(async () => {
      console.log(
        `Prisma database seeded (${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database})`
      );
      await disconnectDatabase();
    })
    .catch(async (err) => {
      console.error('Failed to seed Prisma database:', err);
      await disconnectDatabase();
      process.exit(1);
    });
}
