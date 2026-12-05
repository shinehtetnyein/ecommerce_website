import bcrypt from 'bcryptjs';

export interface SavedAddress {
  id: number;
  label: string;
  recipient: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  isDefault: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  password: string;
  addresses: SavedAddress[];
  createdAt: Date;
}

export interface Admin {
  id: number;
  name: string;
  email: string;
  password: string;
  createdAt: Date;
}

export interface ProductSpecs {
  processor: string;
  memory: string;
  storage: string;
  display: string;
  graphics: string;
  weight: string;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  reviewCount: number;
  salesCount: number;
  description: string;
  specs: ProductSpecs;
  img_name: string;
  gallery: string[];
  isBestSeller: boolean;
  isNewArrival: boolean;
  isTrending: boolean;
  isRecommended: boolean;
  stockqty: number;
  createdAt: Date;
}

export interface ProductDetail {
  id: number;
  product_id: number;
  color: string;
  hex: string;
  stock_qty: number;
  createdAt: Date;
}

export interface ProductReview {
  id: number;
  product_id: number;
  author: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  createdAt: Date;
}

export interface CartItem {
  id: number;
  ownerKey: string;
  product_id: number;
  color: string;
  qty: number;
  createdAt: Date;
}

export interface WishlistItem {
  id: number;
  ownerKey: string;
  product_id: number;
  createdAt: Date;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod =
  | 'Cash On Delivery'
  | 'Bank Transfer'
  | 'Card Verification';

export type PaymentStatus =
  | 'pay_on_delivery'
  | 'awaiting_transfer'
  | 'pending_verification'
  | 'verified';

export interface Order {
  id: number;
  user_id: number | null;
  ownerKey: string;
  order_id: string;
  idempotencyKey?: string;
  customerName: string;
  customerEmail: string;
  phone_number: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  deliveryMethod: 'standard' | 'express' | 'pickup';
  shippingCost: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  promoCode?: string;
  order_status: OrderStatus;
  payment: PaymentMethod;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderDetail {
  id: number;
  order_id: string;
  product_id: number;
  productName: string;
  unitPrice: number;
  color: string;
  qty: number;
  img_name: string;
  createdAt: Date;
}

export interface Message {
  id: number;
  user: number | null;
  senderName: string;
  senderEmail: string;
  subject: string;
  msg: string;
  createdAt: Date;
}

const now = new Date();
const daysAgo = (days: number) => new Date(now.getTime() - days * 86400000);

export const db = {
  users: [
    {
      id: 1,
      name: 'Alex Morgan',
      email: 'alex@example.com',
      phone: '+1 (415) 555-0142',
      password: bcrypt.hashSync('123456', 10),
      addresses: [
        {
          id: 1,
          label: 'Home Studio',
          recipient: 'Alex Morgan',
          phone: '+1 (415) 555-0142',
          address: '742 Evergreen Terrace, Suite 4B',
          city: 'San Francisco',
          region: 'California',
          postalCode: '94107',
          isDefault: true,
        },
      ],
      createdAt: daysAgo(12),
    },
    {
      id: 2,
      name: 'Jamie Lin',
      email: 'jamie@example.com',
      phone: '+1 (212) 555-0199',
      password: bcrypt.hashSync('123456', 10),
      addresses: [
        {
          id: 2,
          label: 'Office',
          recipient: 'Jamie Lin',
          phone: '+1 (212) 555-0199',
          address: '101 Tech Park Ave, Floor 8',
          city: 'New York',
          region: 'New York',
          postalCode: '10013',
          isDefault: true,
        },
      ],
      createdAt: daysAgo(6),
    },
  ] as User[],

  admins: [
    {
      id: 1,
      name: 'shine',
      email: 'shine@gmail.com',
      password: bcrypt.hashSync('123', 10),
      createdAt: daysAgo(30),
    },
  ] as Admin[],

  products: [
    {
      id: 1,
      name: 'Alienware X14 R2',
      slug: 'alienware-x14-r2',
      category: 'Gaming',
      brand: 'Alienware',
      price: 1899,
      originalPrice: 2199,
      rating: 4.9,
      reviewCount: 42,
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
      isBestSeller: true,
      isNewArrival: false,
      isTrending: true,
      isRecommended: true,
      stockqty: 10,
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
      reviewCount: 54,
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
      isBestSeller: true,
      isNewArrival: true,
      isTrending: true,
      isRecommended: true,
      stockqty: 8,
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
      reviewCount: 35,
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
      isBestSeller: true,
      isNewArrival: false,
      isTrending: false,
      isRecommended: true,
      stockqty: 12,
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
      reviewCount: 28,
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
      isBestSeller: false,
      isNewArrival: true,
      isTrending: true,
      isRecommended: false,
      stockqty: 15,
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
      reviewCount: 19,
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
      isBestSeller: false,
      isNewArrival: true,
      isTrending: true,
      isRecommended: true,
      stockqty: 20,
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
      reviewCount: 24,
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
      isBestSeller: false,
      isNewArrival: false,
      isTrending: false,
      isRecommended: true,
      stockqty: 18,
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
      reviewCount: 61,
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
      isBestSeller: true,
      isNewArrival: false,
      isTrending: true,
      isRecommended: true,
      stockqty: 9,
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
      reviewCount: 31,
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
      isBestSeller: false,
      isNewArrival: true,
      isTrending: true,
      isRecommended: false,
      stockqty: 7,
      createdAt: daysAgo(0),
    },
  ] as Product[],

  productDetails: [
    { id: 1, product_id: 1, color: 'Lunar Light', hex: '#E5E7EB', stock_qty: 6, createdAt: daysAgo(8) },
    { id: 2, product_id: 1, color: 'Dark Side of the Moon', hex: '#1F2937', stock_qty: 4, createdAt: daysAgo(8) },
    { id: 3, product_id: 2, color: 'Platinum Silver', hex: '#D1D5DB', stock_qty: 5, createdAt: daysAgo(1) },
    { id: 4, product_id: 2, color: 'Graphite', hex: '#374151', stock_qty: 3, createdAt: daysAgo(1) },
    { id: 5, product_id: 3, color: 'Titan Gray', hex: '#6B7280', stock_qty: 12, createdAt: daysAgo(5) },
    { id: 6, product_id: 4, color: 'Platinum Silver', hex: '#D1D5DB', stock_qty: 10, createdAt: daysAgo(4) },
    { id: 7, product_id: 4, color: 'Midnight Blue', hex: '#1E3A8A', stock_qty: 5, createdAt: daysAgo(4) },
    { id: 8, product_id: 5, color: 'Ice Blue', hex: '#93C5FD', stock_qty: 14, createdAt: daysAgo(3) },
    { id: 9, product_id: 5, color: 'Silver', hex: '#E5E7EB', stock_qty: 6, createdAt: daysAgo(3) },
    { id: 10, product_id: 6, color: 'Graphite', hex: '#4B5563', stock_qty: 18, createdAt: daysAgo(6) },
    { id: 11, product_id: 7, color: 'CNC Silver', hex: '#D1D5DB', stock_qty: 6, createdAt: daysAgo(2) },
    { id: 12, product_id: 7, color: 'Obsidian Black', hex: '#111827', stock_qty: 3, createdAt: daysAgo(2) },
    { id: 13, product_id: 8, color: 'Dark Metallic Moon', hex: '#1F2937', stock_qty: 7, createdAt: daysAgo(0) },
  ] as ProductDetail[],

  reviews: [
    {
      id: 1,
      product_id: 1,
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
      product_id: 2,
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
      product_id: 3,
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
      product_id: 7,
      author: 'Sofia Alvarez',
      rating: 5,
      title: 'Workstation power in an ultrabook silhouette',
      comment:
        'Exports 4K ProRes timelines twice as fast as my previous workstation while staying cool on a desk.',
      verified: true,
      createdAt: daysAgo(1),
    },
  ] as ProductReview[],

  carts: [] as CartItem[],
  wishlists: [] as WishlistItem[],

  orders: [
    {
      id: 1,
      user_id: 1,
      ownerKey: 'user:1',
      order_id: 'ORD-1001',
      customerName: 'Alex Morgan',
      customerEmail: 'alex@example.com',
      phone_number: '+1 (415) 555-0142',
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
      order_status: 'delivered',
      payment: 'Cash On Delivery',
      paymentStatus: 'verified',
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
    {
      id: 2,
      user_id: 2,
      ownerKey: 'user:2',
      order_id: 'ORD-1002',
      customerName: 'Jamie Lin',
      customerEmail: 'jamie@example.com',
      phone_number: '+1 (212) 555-0199',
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
      order_status: 'shipped',
      payment: 'Card Verification',
      paymentStatus: 'verified',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: 3,
      user_id: 1,
      ownerKey: 'user:1',
      order_id: 'ORD-1003',
      customerName: 'Alex Morgan',
      customerEmail: 'alex@example.com',
      phone_number: '+1 (415) 555-0142',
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
      order_status: 'pending',
      payment: 'Bank Transfer',
      paymentStatus: 'awaiting_transfer',
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ] as Order[],

  orderDetails: [
    {
      id: 1,
      order_id: 'ORD-1001',
      product_id: 1,
      productName: 'Alienware X14 R2',
      unitPrice: 1899,
      color: 'Lunar Light',
      qty: 1,
      img_name: 'Alienware.png',
      createdAt: daysAgo(4),
    },
    {
      id: 2,
      order_id: 'ORD-1002',
      product_id: 3,
      productName: 'Latitude 5540 Pro',
      unitPrice: 1250,
      color: 'Titan Gray',
      qty: 2,
      img_name: 'notebook_5540.png',
      createdAt: daysAgo(2),
    },
    {
      id: 3,
      order_id: 'ORD-1003',
      product_id: 2,
      productName: 'XPS 14 OLED',
      unitPrice: 1599,
      color: 'Platinum Silver',
      qty: 1,
      img_name: 'notebook_xps.png',
      createdAt: daysAgo(0),
    },
  ] as OrderDetail[],

  messages: [
    {
      id: 1,
      user: 1,
      senderName: 'Alex Morgan',
      senderEmail: 'alex@example.com',
      subject: 'International Warranty Coverage',
      msg: 'Do you offer international ProSupport warranty coverage on the Alienware X14 R2?',
      createdAt: daysAgo(1),
    },
  ] as Message[],

  nextId: {
    users: 3,
    addresses: 3,
    admins: 2,
    products: 9,
    productDetails: 14,
    reviews: 5,
    carts: 1,
    wishlists: 1,
    orders: 4,
    orderDetails: 4,
    messages: 2,
  },
};

export const VALID_PROMO_CODES: Record<
  string,
  { type: 'percent' | 'fixed'; value: number; minSubtotal: number; label: string }
> = {
  STUDIO10: {
    type: 'percent',
    value: 10,
    minSubtotal: 1000,
    label: '10% off orders over $1,000',
  },
  WELCOME50: {
    type: 'fixed',
    value: 50,
    minSubtotal: 500,
    label: '$50 welcome credit on orders over $500',
  },
};

export function resolveImageUrl(imgName: string): string {
  if (!imgName) return '/images/img/dell/Alienware.png';
  if (imgName.startsWith('/')) return imgName;
  return `/images/img/dell/${imgName}`;
}

export function getProductTotalStock(productId: number): number {
  return db.productDetails
    .filter((d) => d.product_id === productId)
    .reduce((sum, d) => sum + d.stock_qty, 0);
}

export interface PaginationResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
}

export function paginate<T>(
  items: T[],
  pageParam: unknown,
  perPage: number
): PaginationResult<T> {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const parsed = Number.parseInt(String(pageParam ?? '1'), 10);
  const currentPage = Number.isNaN(parsed)
    ? 1
    : Math.min(Math.max(parsed, 1), totalPages);
  const start = (currentPage - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    currentPage,
    totalPages,
    totalItems,
    perPage,
  };
}
