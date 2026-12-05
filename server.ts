import express, { NextFunction, Request, Response } from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db, formatShortDate, paginate, User, Admin } from './src/store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

declare module 'express-session' {
  interface SessionData {
    user?: {
      id: number;
      name: string;
      email: string;
    };
    admin?: {
      id: number;
      name: string;
      email: string;
    };
    flashErrors?: string[];
    flashMessages?: string[];
  }
}

const app = express();
const PORT = Number(process.env.PORT || 3000);

// View engine & static assets
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'ecommerce-laptop-store-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// File upload storage for product images
const uploadDir = path.join(__dirname, 'public', 'images', 'img', 'dell');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safeName);
  },
});
const upload = multer({ storage });

// Common template locals middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const user = req.session.user || null;
  const admin = req.session.admin || null;
  const cartCount = user
    ? db.carts.filter((item) => item.user_id === user.id).length
    : 0;

  res.locals.user = user;
  res.locals.admin = admin;
  res.locals.cartCount = cartCount;
  res.locals.errors = req.session.flashErrors || [];
  res.locals.messages = req.session.flashMessages || [];
  res.locals.formatShortDate = formatShortDate;

  // Clear one-time flash messages after exposing to locals
  delete req.session.flashErrors;
  delete req.session.flashMessages;
  next();
});

function redirectBack(req: Request, res: Response, fallback = '/ecommerce') {
  const referer = req.get('Referer');
  res.redirect(referer || fallback);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.admin) {
    req.session.flashErrors = ['You do not have admin access.'];
    return res.redirect('/admin');
  }
  next();
}

// ==========================================
// ECOMMERCE STOREFRONT ROUTES
// ==========================================

app.get('/', (_req: Request, res: Response) => {
  res.redirect('/ecommerce');
});

app.get('/ecommerce', (_req: Request, res: Response) => {
  const latestProducts = [...db.products]
    .sort((a, b) => b.id - a.id)
    .slice(0, 6);
  res.render('ecommerce/index', { new_products: latestProducts });
});

app.get('/ecommerce/product', (req: Request, res: Response) => {
  const pagination = paginate(db.products, req.query.page, 6);
  res.render('ecommerce/product', {
    products: pagination.items,
    pagination,
    baseUrl: '/ecommerce/product',
    extraQuery: '',
  });
});

function handleSearch(req: Request, res: Response) {
  const rawSearch = (req.body?.search ?? req.query?.search ?? '') as string;
  const query = rawSearch.trim();
  if (!query) {
    return redirectBack(req, res, '/ecommerce');
  }

  const lower = query.toLowerCase();
  const matched = db.products.filter(
    (p) =>
      p.category.toLowerCase().includes(lower) ||
      p.brand.toLowerCase().includes(lower)
  );
  const pagination = paginate(matched, req.query.page, 6);

  res.render('ecommerce/search', {
    searchProduct: pagination.items,
    pagination,
    searchQuery: query,
    baseUrl: '/ecommerce/search',
    extraQuery: `search=${encodeURIComponent(query)}`,
  });
}

app.get('/ecommerce/search', handleSearch);
app.post('/ecommerce/search', handleSearch);

app.get('/ecommerce/detail/:id', (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const product = db.products.filter((p) => p.id === id);
  const color = db.productDetails.filter((d) => d.product_id === id);
  res.render('ecommerce/detail', { product, color });
});

app.get('/ecommerce/cartList', (req: Request, res: Response) => {
  const user = req.session.user;
  if (!user) {
    return res.redirect('/ecommerce/login');
  }

  const list = db.carts
    .filter((c) => c.user_id === user.id)
    .map((c) => {
      const product = db.products.find((p) => p.id === c.product_id);
      if (!product) return null;
      return {
        ...product,
        color: c.color,
        qty: c.qty,
        cart_id: c.id,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  res.render('ecommerce/cartList', { list });
});

function handleAddToCart(req: Request, res: Response) {
  const user = req.session.user;
  if (!user) {
    return res.redirect('/ecommerce/login');
  }

  const productId = Number.parseInt(String(req.params.id), 10);
  const color = String(req.body?.color || '').trim();
  const qty = Number.parseInt(String(req.body?.quantity || ''), 10);

  if (!color || Number.isNaN(qty) || qty < 1) {
    req.session.flashErrors = ['Please select a color and enter a valid quantity.'];
    return redirectBack(req, res, `/ecommerce/detail/${productId}`);
  }

  db.carts.push({
    id: db.nextId.carts++,
    user_id: user.id,
    product_id: productId,
    color,
    qty,
    createdAt: new Date(),
  });

  req.session.flashMessages = ['Adding Successful'];
  return redirectBack(req, res, `/ecommerce/detail/${productId}`);
}

app.post('/ecommerce/cartList:id', handleAddToCart);
app.post('/ecommerce/cartList/:id', handleAddToCart);

app.get('/ecommerce/cartLis/:id/:qty', (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const qty = Number.parseInt(String(req.params.qty), 10);
  const item = db.carts.find((c) => c.id === id);
  if (item) {
    item.qty = (Number.isNaN(qty) ? item.qty : qty) + 1;
  }
  redirectBack(req, res, '/ecommerce/cartList');
});

app.get('/ecommerce/cartLi/:id/:qty', (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const qty = Number.parseInt(String(req.params.qty), 10);
  const item = db.carts.find((c) => c.id === id);
  if (item && qty > 1) {
    item.qty = qty - 1;
  }
  redirectBack(req, res, '/ecommerce/cartList');
});

app.get('/ecommerce/cartList/:id', (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const idx = db.carts.findIndex((c) => c.id === id);
  if (idx !== -1) {
    db.carts.splice(idx, 1);
  }
  redirectBack(req, res, '/ecommerce/cartList');
});

app.post('/ecommerce/checkout/:total', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.redirect('/ecommerce/login');
  }
  const total = Number.parseFloat(String(req.params.total)) || 0;
  res.render('ecommerce/checkout', { total });
});

app.get('/ecommerce/checkout/:total', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.redirect('/ecommerce/login');
  }
  const total = Number.parseFloat(String(req.params.total)) || 0;
  res.render('ecommerce/checkout', { total });
});

function getUserJoinedOrders(userId: number, statuses: string[]) {
  const matchingOrders = db.orders.filter(
    (o) => o.user_id === userId && statuses.includes(o.order_status.toLowerCase())
  );
  const result: Array<{
    brand: string;
    category: string;
    color: string;
    img_name: string;
    price: number;
    qty: number;
    order_id: string;
    order_status: string;
  }> = [];

  for (const order of matchingOrders) {
    const details = db.orderDetails.filter((d) => d.order_id === order.order_id);
    for (const d of details) {
      const product = db.products.find((p) => p.id === d.product_id);
      if (product) {
        result.push({
          brand: product.brand,
          category: product.category,
          color: d.color,
          img_name: product.img_name,
          price: product.price,
          qty: d.qty,
          order_id: order.order_id,
          order_status: order.order_status,
        });
      }
    }
  }
  return result;
}

app.post('/ecommerce/currentOrder', (req: Request, res: Response) => {
  const user = req.session.user;
  if (!user) {
    return res.redirect('/ecommerce/login');
  }

  const address = String(req.body?.address || '').trim();
  const phone = String(req.body?.phone || '').trim();
  const payment = String(req.body?.payment || '').trim();

  if (!address || !phone || !payment) {
    req.session.flashErrors = ['Please fill in address, phone, and payment type.'];
    return redirectBack(req, res, '/ecommerce/cartList');
  }

  const oid = `o${db.orders.length + 1}`;
  const now = new Date();
  db.orders.push({
    id: db.nextId.orders++,
    user_id: user.id,
    order_id: oid,
    phone_number: phone,
    address,
    order_status: 'pending',
    payment,
    createdAt: now,
    updatedAt: now,
  });

  const userCart = db.carts.filter((c) => c.user_id === user.id);
  for (const record of userCart) {
    db.orderDetails.push({
      id: db.nextId.orderDetails++,
      order_id: oid,
      product_id: record.product_id,
      color: record.color,
      qty: record.qty,
      createdAt: now,
    });
  }

  // Remove checked-out cart items
  for (let i = db.carts.length - 1; i >= 0; i--) {
    if (db.carts[i].user_id === user.id) {
      db.carts.splice(i, 1);
    }
  }

  const orders = getUserJoinedOrders(user.id, ['pending']);
  res.render('ecommerce/currentOrder', { orders });
});

app.get('/ecommerce/currentOrder', (req: Request, res: Response) => {
  const user = req.session.user;
  if (!user) {
    return res.redirect('/ecommerce/login');
  }
  const orders = getUserJoinedOrders(user.id, ['pending']);
  res.render('ecommerce/currentOrder', { orders });
});

app.get('/ecommerce/order', (req: Request, res: Response) => {
  const user = req.session.user;
  if (!user) {
    return res.redirect('/ecommerce/login');
  }
  const orders_h = getUserJoinedOrders(user.id, ['deliver', 'delivery']);
  res.render('ecommerce/order', { orders_h });
});

// ==========================================
// USER AUTH & CONTACT ROUTES
// ==========================================

app.get('/ecommerce/contactUs', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.redirect('/ecommerce/login');
  }
  res.render('ecommerce/contactUs');
});

app.post('/ecommerce/contactUs', (req: Request, res: Response) => {
  const user = req.session.user;
  if (!user) {
    return res.redirect('/ecommerce/login');
  }
  const msg = String(req.body?.msg || '').trim();
  if (!msg) {
    req.session.flashErrors = ['Please enter a message.'];
    return redirectBack(req, res, '/ecommerce/contactUs');
  }
  db.messages.push({
    id: db.nextId.messages++,
    user: user.id,
    msg,
    createdAt: new Date(),
  });
  req.session.flashMessages = ['Message sent successfully'];
  redirectBack(req, res, '/ecommerce/contactUs');
});

app.get('/ecommerce/login', (_req: Request, res: Response) => {
  res.render('ecommerce/login');
});

app.post('/ecommerce', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    req.session.flashErrors = ['Email and password are required.'];
    return res.redirect('/ecommerce/login');
  }

  const foundUser: User | undefined = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );

  if (!foundUser) {
    req.session.flashErrors = ['Please enter your email'];
    return res.redirect('/ecommerce/login');
  }

  if (!bcrypt.compareSync(password, foundUser.password)) {
    req.session.flashErrors = ['email and password are not match'];
    return res.redirect('/ecommerce/login');
  }

  req.session.user = {
    id: foundUser.id,
    name: foundUser.name,
    email: foundUser.email,
  };
  return res.redirect('/ecommerce');
});

app.get('/ecommerce/logout', (req: Request, res: Response) => {
  delete req.session.user;
  res.redirect('/ecommerce/login');
});

app.get('/ecommerce/register', (_req: Request, res: Response) => {
  res.render('ecommerce/register');
});

app.post('/ecommerce/register', (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const passwordConfirmation = String(req.body?.password_confirmation || '');

  const validationErrors: string[] = [];
  if (!name) validationErrors.push('The name field is required.');
  if (!email) validationErrors.push('The email field is required.');
  if (!password) validationErrors.push('The password field is required.');
  if (password && password !== passwordConfirmation) {
    validationErrors.push('The password field confirmation does not match.');
  }
  if (
    email &&
    db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())
  ) {
    validationErrors.push('The email has already been taken.');
  }

  if (validationErrors.length > 0) {
    req.session.flashErrors = validationErrors;
    return res.redirect('/ecommerce/register');
  }

  db.users.push({
    id: db.nextId.users++,
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    createdAt: new Date(),
  });

  req.session.flashMessages = ['Registration successful! Please log in.'];
  res.redirect('/ecommerce/login');
});

// ==========================================
// ADMIN LOGIN & PANEL ROUTES
// ==========================================

app.get('/admin', (_req: Request, res: Response) => {
  res.render('admin/index');
});

app.post('/admin/dashboard', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    req.session.flashErrors = ['Email and password are required.'];
    return res.redirect('/admin');
  }

  const foundAdmin: Admin | undefined = db.admins.find(
    (a) => a.email.toLowerCase() === email.toLowerCase()
  );

  if (!foundAdmin) {
    req.session.flashErrors = ['Please enter your email'];
    return res.redirect('/admin');
  }

  if (!bcrypt.compareSync(password, foundAdmin.password)) {
    req.session.flashErrors = ['email and password are not match'];
    return res.redirect('/admin');
  }

  req.session.admin = {
    id: foundAdmin.id,
    name: foundAdmin.name,
    email: foundAdmin.email,
  };
  return res.redirect('/admin/dashboard');
});

app.get('/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
  const currentYear = new Date().getFullYear();
  const deliveredOrders = db.orders.filter(
    (o) =>
      o.order_status.toLowerCase() === 'deliver' &&
      o.createdAt.getFullYear() === currentYear
  );

  const saleByDayMap = new Map<number, number>();
  const orderByDayMap = new Map<number, number>();

  for (const o of deliveredOrders) {
    const cDay = o.createdAt.getDate();
    saleByDayMap.set(cDay, (saleByDayMap.get(cDay) || 0) + 1);
    const uDay = o.updatedAt.getDate();
    orderByDayMap.set(uDay, (orderByDayMap.get(uDay) || 0) + 1);
  }

  const sale_days = Array.from(saleByDayMap.keys()).sort((a, b) => a - b);
  const sale_totals = sale_days.map((d) => saleByDayMap.get(d) || 0);
  const order_days = Array.from(orderByDayMap.keys()).sort((a, b) => a - b);
  const order_totals = order_days.map((d) => orderByDayMap.get(d) || 0);

  const usersCount = db.users.length;
  const pendingOrdersCount = db.orders.filter(
    (o) => o.order_status.toLowerCase() === 'pending'
  ).length;
  const messagesCount = db.messages.length;

  let salesAmount = 0;
  for (const detail of db.orderDetails) {
    const product = db.products.find((p) => p.id === detail.product_id);
    if (product) {
      salesAmount += product.price * detail.qty;
    }
  }

  res.render('admin/dashboard', {
    sale_days,
    sale_totals,
    order_days,
    order_totals,
    users: usersCount,
    orders: pendingOrdersCount,
    messages: messagesCount,
    sales: salesAmount,
  });
});

function getAdminJoinedOrders(status: string) {
  const targetStatus = status.toLowerCase();
  const list: Array<{
    name: string;
    phone_number: string;
    address: string;
    category: string;
    brand: string;
    color: string;
    price: number;
    qty: number;
    payment: string;
    order_id: string;
    order_status: string;
    created_at: Date;
  }> = [];

  for (const order of db.orders) {
    if (order.order_status.toLowerCase() !== targetStatus) continue;
    const user = db.users.find((u) => u.id === order.user_id);
    const details = db.orderDetails.filter((d) => d.order_id === order.order_id);
    for (const d of details) {
      const product = db.products.find((p) => p.id === d.product_id);
      if (product) {
        list.push({
          name: user?.name || 'Guest',
          phone_number: order.phone_number,
          address: order.address,
          category: product.category,
          brand: product.brand,
          color: d.color,
          price: product.price,
          qty: d.qty,
          payment: order.payment,
          order_id: order.order_id,
          order_status: order.order_status,
          created_at: order.createdAt,
        });
      }
    }
  }
  return list;
}

app.get('/admin/order', requireAdmin, (_req: Request, res: Response) => {
  const orders = getAdminJoinedOrders('pending');
  res.render('admin/order', { orders });
});

app.get('/admin/order/:order_id', requireAdmin, (req: Request, res: Response) => {
  const orderId = String(req.params.order_id);
  const order = db.orders.find((o) => o.order_id === orderId);
  if (order) {
    order.order_status = 'deliver';
    order.updatedAt = new Date();
  }
  res.redirect('/admin/order');
});

app.get('/admin/product', requireAdmin, (req: Request, res: Response) => {
  const joined = db.productDetails
    .map((detail) => {
      const product = db.products.find((p) => p.id === detail.product_id);
      if (!product) return null;
      return {
        id: product.id,
        pd_id: detail.id,
        product_id: detail.product_id,
        category: product.category,
        brand: product.brand,
        price: product.price,
        img_name: product.img_name,
        color: detail.color,
        qty: detail.stock_qty,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const pagination = paginate(joined, req.query.page, 4);
  res.render('admin/product', {
    modifyProducts: pagination.items,
    pagination,
    baseUrl: '/admin/product',
    extraQuery: '',
  });
});

app.get('/admin/newProduct', requireAdmin, (_req: Request, res: Response) => {
  res.render('admin/newProduct');
});

app.post(
  '/admin/added',
  requireAdmin,
  upload.single('img_name'),
  (req: Request, res: Response) => {
    const category = String(req.body?.category || '').trim();
    const brand = String(req.body?.brand || '').trim();
    const color = String(req.body?.color || '').trim();
    const price = Number.parseInt(String(req.body?.price || '0'), 10) || 0;
    const stock_qty = Number.parseInt(String(req.body?.stock_qty || '0'), 10) || 0;

    const imgName = req.file ? req.file.filename : 'Alienware.png';
    const newProductId = db.nextId.products++;

    db.products.push({
      id: newProductId,
      category,
      brand,
      price,
      stockqty: 0,
      img_name: imgName,
      createdAt: new Date(),
    });

    db.productDetails.push({
      id: db.nextId.productDetails++,
      product_id: newProductId,
      color,
      stock_qty,
      createdAt: new Date(),
    });

    req.session.flashErrors = ['New Product inserted'];
    redirectBack(req, res, '/admin/newProduct');
  }
);

app.get('/admin/addDetail', requireAdmin, (_req: Request, res: Response) => {
  res.render('admin/addDetail');
});

app.post('/admin/color.added', requireAdmin, (req: Request, res: Response) => {
  const maxPid = db.products.reduce((max, p) => Math.max(max, p.id), 0);
  const color = String(req.body?.color || '').trim();
  const stock_qty = Number.parseInt(String(req.body?.stock_qty || '0'), 10) || 0;

  if (maxPid > 0 && color) {
    db.productDetails.push({
      id: db.nextId.productDetails++,
      product_id: maxPid,
      color,
      stock_qty,
      createdAt: new Date(),
    });
  }

  req.session.flashErrors = ['New color and qty inserted'];
  redirectBack(req, res, '/admin/addDetail');
});

app.get('/admin/edit/:pid/:pd_id', requireAdmin, (req: Request, res: Response) => {
  const pid = Number.parseInt(String(req.params.pid), 10);
  const pdId = Number.parseInt(String(req.params.pd_id), 10);

  const product = db.products.find((p) => p.id === pid);
  const detail = db.productDetails.find(
    (d) => d.product_id === pid && d.id === pdId
  );

  const products =
    product && detail
      ? [
          {
            id: product.id,
            pd_id: detail.id,
            category: product.category,
            brand: product.brand,
            color: detail.color,
            price: product.price,
            stock_qty: detail.stock_qty,
          },
        ]
      : [];

  res.render('admin/edit', { products });
});

app.post('/admin/edit/:pid/:pd_id', requireAdmin, (req: Request, res: Response) => {
  const pid = Number.parseInt(String(req.params.pid), 10);
  const pdId = Number.parseInt(String(req.params.pd_id), 10);

  const product = db.products.find((p) => p.id === pid);
  const detail = db.productDetails.find(
    (d) => d.product_id === pid && d.id === pdId
  );

  if (product) {
    product.category = String(req.body?.category ?? product.category).trim();
    product.brand = String(req.body?.brand ?? product.brand).trim();
    const parsedPrice = Number.parseInt(String(req.body?.price ?? product.price), 10);
    if (!Number.isNaN(parsedPrice)) product.price = parsedPrice;
  }

  if (detail) {
    detail.color = String(req.body?.color ?? detail.color).trim();
    const parsedQty = Number.parseInt(
      String(req.body?.stock_qty ?? detail.stock_qty),
      10
    );
    if (!Number.isNaN(parsedQty)) detail.stock_qty = parsedQty;
  }

  res.redirect('/admin/product');
});

app.get('/admin/delete/:pid/:color', requireAdmin, (req: Request, res: Response) => {
  const pid = Number.parseInt(String(req.params.pid), 10);
  const color = decodeURIComponent(String(req.params.color));
  for (let i = db.productDetails.length - 1; i >= 0; i--) {
    if (
      db.productDetails[i].product_id === pid &&
      db.productDetails[i].color === color
    ) {
      db.productDetails.splice(i, 1);
    }
  }
  redirectBack(req, res, '/admin/product');
});

app.get('/admin/customer', requireAdmin, (req: Request, res: Response) => {
  const pagination = paginate(db.users, req.query.page, 4);
  res.render('admin/customer', {
    users: pagination.items,
    pagination,
    baseUrl: '/admin/customer',
    extraQuery: '',
  });
});

app.get('/admin/customer/:user_id', requireAdmin, (req: Request, res: Response) => {
  const userId = Number.parseInt(String(req.params.user_id), 10);
  const idx = db.users.findIndex((u) => u.id === userId);
  if (idx !== -1) {
    db.users.splice(idx, 1);
  }
  redirectBack(req, res, '/admin/customer');
});

app.get('/admin/saleList', requireAdmin, (req: Request, res: Response) => {
  const delivered = getAdminJoinedOrders('deliver');
  const pagination = paginate(delivered, req.query.page, 6);
  res.render('admin/saleList', {
    orders: pagination.items,
    pagination,
    baseUrl: '/admin/saleList',
    extraQuery: '',
  });
});

app.get('/admin/message', requireAdmin, (_req: Request, res: Response) => {
  const messagesList = db.messages.map((m) => {
    const user = db.users.find((u) => u.id === m.user);
    return {
      id: m.id,
      name: user?.name || 'Deleted User',
      email: user?.email || '-',
      msg: m.msg,
    };
  });
  res.render('admin/message', { messagesList });
});

app.get('/admin/message/:message_id', requireAdmin, (req: Request, res: Response) => {
  const messageId = Number.parseInt(String(req.params.message_id), 10);
  const idx = db.messages.findIndex((m) => m.id === messageId);
  if (idx !== -1) {
    db.messages.splice(idx, 1);
  }
  redirectBack(req, res, '/admin/message');
});

app.get('/admin/adminAccount', requireAdmin, (_req: Request, res: Response) => {
  res.render('admin/adminAccount');
});

app.post('/admin/adminAccount', requireAdmin, (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');

  if (!name || !email || !password) {
    req.session.flashErrors = ['All fields are required.'];
    return redirectBack(req, res, '/admin/adminAccount');
  }

  db.admins.push({
    id: db.nextId.admins++,
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    createdAt: new Date(),
  });

  req.session.flashErrors = ['Create Account successfully'];
  redirectBack(req, res, '/admin/adminAccount');
});

app.get('/admin/profile', requireAdmin, (req: Request, res: Response) => {
  const currentAdmin = db.admins.filter((a) => a.id === req.session.admin!.id);
  res.render('admin/profile', { admins: currentAdmin });
});

app.post('/admin/profile', requireAdmin, (req: Request, res: Response) => {
  const target = db.admins.find((a) => a.id === req.session.admin!.id);
  if (target) {
    target.name = String(req.body?.name || target.name).trim();
    target.email = String(req.body?.email || target.email).trim();
    const pwd = String(req.body?.password || '');
    if (pwd) {
      target.password = bcrypt.hashSync(pwd, 10);
    }
  }
  delete req.session.admin;
  req.session.flashErrors = ['Update Successful'];
  res.redirect('/admin');
});

app.get('/admin/logout', (req: Request, res: Response) => {
  delete req.session.admin;
  res.redirect('/admin');
});

app.get('/admin/search', requireAdmin, (req: Request, res: Response) => {
  const query = String(req.query?.search || '').trim().toLowerCase();
  const admin_products = db.productDetails
    .map((detail) => {
      const product = db.products.find((p) => p.id === detail.product_id);
      if (!product) return null;
      return {
        id: product.id,
        category: product.category,
        brand: product.brand,
        price: product.price,
        color: detail.color,
        stock_qty: detail.stock_qty,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .filter(
      (item) =>
        !query ||
        item.category.toLowerCase().includes(query) ||
        item.brand.toLowerCase().includes(query)
    );

  res.render('admin/search', { admin_products });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
