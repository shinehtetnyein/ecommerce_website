import bcrypt from 'bcryptjs';

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  createdAt: Date;
}

export interface Admin {
  id: number;
  name: string;
  email: string;
  password: string;
  createdAt: Date;
}

export interface Product {
  id: number;
  category: string;
  brand: string;
  price: number;
  stockqty: number;
  img_name: string;
  createdAt: Date;
}

export interface ProductDetail {
  id: number;
  product_id: number;
  color: string;
  stock_qty: number;
  createdAt: Date;
}

export interface CartItem {
  id: number;
  user_id: number;
  product_id: number;
  color: string;
  qty: number;
  createdAt: Date;
}

export interface Order {
  id: number;
  user_id: number;
  order_id: string;
  phone_number: string;
  address: string;
  order_status: string;
  payment: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderDetail {
  id: number;
  order_id: string;
  product_id: number;
  color: string;
  qty: number;
  createdAt: Date;
}

export interface Message {
  id: number;
  user: number;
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
      password: bcrypt.hashSync('123456', 10),
      createdAt: daysAgo(10),
    },
    {
      id: 2,
      name: 'Jamie Lin',
      email: 'jamie@example.com',
      password: bcrypt.hashSync('123456', 10),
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
      category: 'Alienware Gaming',
      brand: 'Dell',
      price: 1899,
      stockqty: 10,
      img_name: 'Alienware.png',
      createdAt: daysAgo(6),
    },
    {
      id: 2,
      category: 'Inspiron 16',
      brand: 'Dell',
      price: 950,
      stockqty: 15,
      img_name: 'Inspiron16.png',
      createdAt: daysAgo(5),
    },
    {
      id: 3,
      category: 'Latitude 5540',
      brand: 'Dell',
      price: 1250,
      stockqty: 12,
      img_name: 'notebook_5540.png',
      createdAt: daysAgo(4),
    },
    {
      id: 4,
      category: 'Inspiron 14 Plus',
      brand: 'Dell',
      price: 899,
      stockqty: 20,
      img_name: 'notebook_inspiron.png',
      createdAt: daysAgo(3),
    },
    {
      id: 5,
      category: 'Latitude 3540',
      brand: 'Dell',
      price: 799,
      stockqty: 18,
      img_name: 'notebook_latitude15.png',
      createdAt: daysAgo(2),
    },
    {
      id: 6,
      category: 'XPS 14 Ultrabook',
      brand: 'Dell',
      price: 1599,
      stockqty: 8,
      img_name: 'notebook_xps.png',
      createdAt: daysAgo(1),
    },
  ] as Product[],

  productDetails: [
    { id: 1, product_id: 1, color: 'Lunar Light', stock_qty: 6, createdAt: daysAgo(6) },
    { id: 2, product_id: 1, color: 'Dark Side of the Moon', stock_qty: 4, createdAt: daysAgo(6) },
    { id: 3, product_id: 2, color: 'Platinum Silver', stock_qty: 10, createdAt: daysAgo(5) },
    { id: 4, product_id: 2, color: 'Midnight Blue', stock_qty: 5, createdAt: daysAgo(5) },
    { id: 5, product_id: 3, color: 'Titan Gray', stock_qty: 12, createdAt: daysAgo(4) },
    { id: 6, product_id: 4, color: 'Ice Blue', stock_qty: 14, createdAt: daysAgo(3) },
    { id: 7, product_id: 4, color: 'Silver', stock_qty: 6, createdAt: daysAgo(3) },
    { id: 8, product_id: 5, color: 'Graphite', stock_qty: 18, createdAt: daysAgo(2) },
    { id: 9, product_id: 6, color: 'Platinum', stock_qty: 5, createdAt: daysAgo(1) },
    { id: 10, product_id: 6, color: 'Graphite', stock_qty: 3, createdAt: daysAgo(1) },
  ] as ProductDetail[],

  carts: [] as CartItem[],

  orders: [
    {
      id: 1,
      user_id: 1,
      order_id: 'o1',
      phone_number: '555-0142',
      address: '742 Evergreen Terrace, Yangon',
      order_status: 'deliver',
      payment: 'Cash On Delivery',
      createdAt: daysAgo(4),
      updatedAt: daysAgo(3),
    },
    {
      id: 2,
      user_id: 2,
      order_id: 'o2',
      phone_number: '555-0199',
      address: '101 Tech Park Ave, Mandalay',
      order_status: 'deliver',
      payment: 'Visa card',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      id: 3,
      user_id: 1,
      order_id: 'o3',
      phone_number: '555-0142',
      address: '742 Evergreen Terrace, Yangon',
      order_status: 'pending',
      payment: 'Mobile banking',
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ] as Order[],

  orderDetails: [
    { id: 1, order_id: 'o1', product_id: 1, color: 'Lunar Light', qty: 1, createdAt: daysAgo(4) },
    { id: 2, order_id: 'o2', product_id: 3, color: 'Titan Gray', qty: 2, createdAt: daysAgo(2) },
    { id: 3, order_id: 'o3', product_id: 6, color: 'Platinum', qty: 1, createdAt: daysAgo(0) },
  ] as OrderDetail[],

  messages: [
    {
      id: 1,
      user: 1,
      msg: 'Do you offer international warranty on the Alienware X14 R2?',
      createdAt: daysAgo(1),
    },
  ] as Message[],

  nextId: {
    users: 3,
    admins: 2,
    products: 7,
    productDetails: 11,
    carts: 1,
    orders: 4,
    orderDetails: 4,
    messages: 2,
  },
};

export interface PaginationResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  perPage: number;
}

export function paginate<T>(items: T[], pageParam: unknown, perPage: number): PaginationResult<T> {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const parsed = Number.parseInt(String(pageParam ?? '1'), 10);
  const currentPage = Number.isNaN(parsed) ? 1 : Math.min(Math.max(parsed, 1), totalPages);
  const start = (currentPage - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    currentPage,
    totalPages,
    totalItems,
    perPage,
  };
}

export function formatShortDate(date: Date, style: 'mdy' | 'ymd' = 'mdy'): string {
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return style === 'ymd' ? `${yy}/${mm}/${dd}` : `${mm}-${dd}-${yy}`;
}
