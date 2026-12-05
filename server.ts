import express, { NextFunction, Request, Response } from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  db,
  getProductTotalStock,
  OrderStatus,
  paginate,
  PaymentMethod,
  PaymentStatus,
  Product,
  resolveImageUrl,
  VALID_PROMO_CODES,
} from './src/store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

declare module 'express-session' {
  interface SessionData {
    guestId?: string;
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
  }
}

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.set('trust proxy', 1);
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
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
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

function getGuestKey(req: Request): string {
  if (!req.session.guestId) {
    req.session.guestId = crypto.randomUUID();
  }
  return `guest:${req.session.guestId}`;
}

function getOwnerKey(req: Request): string {
  if (req.session.user) {
    return `user:${req.session.user.id}`;
  }
  return getGuestKey(req);
}

function mergeGuestDataToUser(guestKey: string, userId: number) {
  const userKey = `user:${userId}`;
  // Merge cart items
  const guestCart = db.carts.filter((c) => c.ownerKey === guestKey);
  for (const item of guestCart) {
    const existing = db.carts.find(
      (c) =>
        c.ownerKey === userKey &&
        c.product_id === item.product_id &&
        c.color === item.color
    );
    const variant = db.productDetails.find(
      (d) => d.product_id === item.product_id && d.color === item.color
    );
    const maxStock = variant ? variant.stock_qty : 10;
    if (existing) {
      existing.qty = Math.min(existing.qty + item.qty, Math.max(1, maxStock));
    } else {
      item.ownerKey = userKey;
    }
  }
  for (let i = db.carts.length - 1; i >= 0; i--) {
    if (db.carts[i].ownerKey === guestKey) {
      db.carts.splice(i, 1);
    }
  }

  // Merge wishlist items
  const guestWishlist = db.wishlists.filter((w) => w.ownerKey === guestKey);
  for (const w of guestWishlist) {
    const already = db.wishlists.some(
      (uw) => uw.ownerKey === userKey && uw.product_id === w.product_id
    );
    if (!already) {
      w.ownerKey = userKey;
    }
  }
  for (let i = db.wishlists.length - 1; i >= 0; i--) {
    if (db.wishlists[i].ownerKey === guestKey) {
      db.wishlists.splice(i, 1);
    }
  }
}

function serializeProduct(p: Product) {
  const variants = db.productDetails.filter((d) => d.product_id === p.id);
  const totalStock = variants.reduce((sum, v) => sum + v.stock_qty, 0);
  const discountPercent =
    p.originalPrice && p.originalPrice > p.price
      ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
      : 0;
  return {
    ...p,
    imageUrl: resolveImageUrl(p.img_name),
    variants,
    totalStock,
    discountPercent,
  };
}

function computeCartSummary(
  ownerKey: string,
  deliveryMethod: 'standard' | 'express' | 'pickup' = 'standard',
  promoCodeInput?: string
) {
  const rawItems = db.carts.filter((c) => c.ownerKey === ownerKey);
  const items = rawItems
    .map((c) => {
      const product = db.products.find((p) => p.id === c.product_id);
      if (!product) return null;
      const variant = db.productDetails.find(
        (d) => d.product_id === c.product_id && d.color === c.color
      );
      return {
        id: c.id,
        product_id: c.product_id,
        name: product.name,
        category: product.category,
        brand: product.brand,
        imageUrl: resolveImageUrl(product.img_name),
        color: c.color,
        hex: variant?.hex || '#111827',
        unitPrice: product.price,
        originalPrice: product.originalPrice,
        qty: c.qty,
        maxStock: variant?.stock_qty ?? 0,
        lineTotal: product.price * c.qty,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const originalSubtotal = items.reduce(
    (sum, item) => sum + (item.originalPrice || item.unitPrice) * item.qty,
    0
  );

  let discountAmount = 0;
  let appliedPromo: { code: string; label: string } | null = null;
  let promoError: string | null = null;

  const trimmedCode = (promoCodeInput || '').trim().toUpperCase();
  if (trimmedCode) {
    const rule = VALID_PROMO_CODES[trimmedCode];
    if (!rule) {
      promoError = 'Promo code is invalid or expired.';
    } else if (subtotal < rule.minSubtotal) {
      promoError = `Code ${trimmedCode} requires a subtotal of at least $${rule.minSubtotal}.`;
    } else {
      discountAmount =
        rule.type === 'percent'
          ? Math.round((subtotal * rule.value) / 100)
          : Math.min(rule.value, subtotal);
      appliedPromo = { code: trimmedCode, label: rule.label };
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  let shippingCost = 0;
  if (items.length > 0) {
    if (deliveryMethod === 'express') {
      shippingCost = 29;
    } else if (deliveryMethod === 'standard') {
      shippingCost = discountedSubtotal >= 1000 ? 0 : 15;
    } else {
      shippingCost = 0;
    }
  }

  const taxAmount = Math.round(discountedSubtotal * 0.05);
  const totalAmount = discountedSubtotal + shippingCost + taxAmount;
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);

  return {
    items,
    itemCount,
    subtotal,
    originalSubtotal,
    productSavings: Math.max(0, originalSubtotal - subtotal),
    discountAmount,
    appliedPromo,
    promoError,
    deliveryMethod,
    shippingCost,
    freeShippingThreshold: 1000,
    taxAmount,
    totalAmount,
  };
}

function requireAdminApi(req: Request, res: Response, next: NextFunction) {
  if (!req.session.admin) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  next();
}

// ==========================================
// CATALOG & PRODUCT APIs
// ==========================================

app.get('/api/products', (req: Request, res: Response) => {
  const {
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    collection,
    sort = 'featured',
    q,
    page = '1',
    limit = '12',
  } = req.query;

  let list = db.products.map(serializeProduct);

  if (category && String(category) !== 'All') {
    const target = String(category).toLowerCase();
    list = list.filter((p) => p.category.toLowerCase() === target);
  }

  if (brand && String(brand) !== 'All') {
    const target = String(brand).toLowerCase();
    list = list.filter((p) => p.brand.toLowerCase() === target);
  }

  if (minPrice !== undefined && String(minPrice) !== '') {
    const min = Number(minPrice);
    if (!Number.isNaN(min)) list = list.filter((p) => p.price >= min);
  }

  if (maxPrice !== undefined && String(maxPrice) !== '') {
    const max = Number(maxPrice);
    if (!Number.isNaN(max)) list = list.filter((p) => p.price <= max);
  }

  if (minRating !== undefined && String(minRating) !== '') {
    const rating = Number(minRating);
    if (!Number.isNaN(rating)) list = list.filter((p) => p.rating >= rating);
  }

  if (String(inStock) === 'true') {
    list = list.filter((p) => p.totalStock > 0);
  }

  if (collection) {
    const col = String(collection).toLowerCase();
    if (col === 'bestseller') list = list.filter((p) => p.isBestSeller);
    else if (col === 'new') list = list.filter((p) => p.isNewArrival);
    else if (col === 'trending') list = list.filter((p) => p.isTrending);
    else if (col === 'recommended') list = list.filter((p) => p.isRecommended);
  }

  if (q && String(q).trim() !== '') {
    const query = String(q).trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.specs.processor.toLowerCase().includes(query)
    );
  }

  switch (String(sort)) {
    case 'price_asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'newest':
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
    case 'bestselling':
      list.sort((a, b) => b.salesCount - a.salesCount);
      break;
    default:
      list.sort((a, b) => {
        const scoreA = (a.isBestSeller ? 2 : 0) + (a.isTrending ? 1 : 0);
        const scoreB = (b.isBestSeller ? 2 : 0) + (b.isTrending ? 1 : 0);
        return scoreB - scoreA || a.id - b.id;
      });
  }

  const perPage = Math.min(Math.max(Number(limit) || 12, 1), 48);
  const paged = paginate(list, page, perPage);

  const categories = Array.from(new Set(db.products.map((p) => p.category)));
  const brands = Array.from(new Set(db.products.map((p) => p.brand)));
  const prices = db.products.map((p) => p.price);

  res.json({
    ...paged,
    facets: {
      categories,
      brands,
      minPrice: prices.length ? Math.min(...prices) : 0,
      maxPrice: prices.length ? Math.max(...prices) : 3000,
    },
  });
});

app.get('/api/products/:id', (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const found = db.products.find((p) => p.id === id);
  if (!found) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const product = serializeProduct(found);
  const reviews = db.reviews
    .filter((r) => r.product_id === id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const related = db.products
    .filter((p) => p.id !== id && p.category === found.category)
    .slice(0, 3)
    .map(serializeProduct);

  const recommended = db.products
    .filter((p) => p.id !== id && p.isRecommended)
    .slice(0, 4)
    .map(serializeProduct);

  res.json({
    product,
    reviews,
    related,
    recommended,
  });
});

app.post('/api/products/:id/reviews', (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const product = db.products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const author = String(
    req.body?.author || req.session.user?.name || ''
  ).trim();
  const title = String(req.body?.title || '').trim();
  const comment = String(req.body?.comment || '').trim();
  const rating = Number(req.body?.rating);

  if (!author || !title || !comment || Number.isNaN(rating) || rating < 1 || rating > 5) {
    return res
      .status(400)
      .json({ error: 'Please provide your name, rating (1–5), title, and review.' });
  }

  const newReview = {
    id: db.nextId.reviews++,
    product_id: id,
    author,
    rating: Math.round(rating),
    title,
    comment,
    verified: Boolean(req.session.user),
    createdAt: new Date(),
  };
  db.reviews.push(newReview);

  const allReviews = db.reviews.filter((r) => r.product_id === id);
  const avg =
    allReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, allReviews.length);
  product.rating = Number(avg.toFixed(1));
  product.reviewCount = allReviews.length;

  res.status(201).json({ review: newReview, rating: product.rating, reviewCount: product.reviewCount });
});

// ==========================================
// CART & WISHLIST APIs (Guest + Authenticated)
// ==========================================

app.get('/api/cart', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const deliveryRaw = String(req.query.deliveryMethod || 'standard');
  const deliveryMethod =
    deliveryRaw === 'express' || deliveryRaw === 'pickup' ? deliveryRaw : 'standard';
  const promoCode = String(req.query.promoCode || '');
  res.json(computeCartSummary(ownerKey, deliveryMethod, promoCode));
});

app.post('/api/cart', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const productId = Number.parseInt(String(req.body?.productId), 10);
  const qty = Number.parseInt(String(req.body?.qty ?? '1'), 10);
  const requestedColor = String(req.body?.color || '').trim();

  const product = db.products.find((p) => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const variants = db.productDetails.filter((d) => d.product_id === productId);
  const variant = requestedColor
    ? variants.find((v) => v.color === requestedColor)
    : variants.find((v) => v.stock_qty > 0) || variants[0];

  if (!variant) {
    return res.status(400).json({ error: 'Selected configuration is unavailable.' });
  }
  if (Number.isNaN(qty) || qty < 1) {
    return res.status(400).json({ error: 'Quantity must be at least 1.' });
  }
  if (variant.stock_qty < 1) {
    return res.status(409).json({ error: `${product.name} (${variant.color}) is out of stock.` });
  }

  const existing = db.carts.find(
    (c) =>
      c.ownerKey === ownerKey &&
      c.product_id === productId &&
      c.color === variant.color
  );

  const nextQty = (existing ? existing.qty : 0) + qty;
  if (nextQty > variant.stock_qty) {
    return res.status(409).json({
      error: `Only ${variant.stock_qty} unit(s) available for ${product.name} (${variant.color}).`,
    });
  }

  if (existing) {
    existing.qty = nextQty;
  } else {
    db.carts.push({
      id: db.nextId.carts++,
      ownerKey,
      product_id: productId,
      color: variant.color,
      qty,
      createdAt: new Date(),
    });
  }

  res.status(201).json(computeCartSummary(ownerKey));
});

app.patch('/api/cart/:id', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const id = Number.parseInt(String(req.params.id), 10);
  const qty = Number.parseInt(String(req.body?.qty), 10);

  const item = db.carts.find((c) => c.id === id && c.ownerKey === ownerKey);
  if (!item) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  if (Number.isNaN(qty) || qty < 1) {
    return res.status(400).json({ error: 'Quantity must be at least 1.' });
  }

  const variant = db.productDetails.find(
    (d) => d.product_id === item.product_id && d.color === item.color
  );
  if (variant && qty > variant.stock_qty) {
    return res.status(409).json({
      error: `Only ${variant.stock_qty} unit(s) available in stock.`,
    });
  }

  item.qty = qty;
  const deliveryRaw = String(req.body?.deliveryMethod || 'standard');
  const deliveryMethod =
    deliveryRaw === 'express' || deliveryRaw === 'pickup' ? deliveryRaw : 'standard';
  const promoCode = String(req.body?.promoCode || '');
  res.json(computeCartSummary(ownerKey, deliveryMethod, promoCode));
});

app.delete('/api/cart/:id', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const id = Number.parseInt(String(req.params.id), 10);
  const idx = db.carts.findIndex((c) => c.id === id && c.ownerKey === ownerKey);
  if (idx === -1) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }
  db.carts.splice(idx, 1);
  res.json(computeCartSummary(ownerKey));
});

app.get('/api/wishlist', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const productIds = db.wishlists
    .filter((w) => w.ownerKey === ownerKey)
    .map((w) => w.product_id);
  const products = db.products
    .filter((p) => productIds.includes(p.id))
    .map(serializeProduct);
  res.json({ productIds, products });
});

app.post('/api/wishlist/toggle', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const productId = Number.parseInt(String(req.body?.productId), 10);
  if (!db.products.some((p) => p.id === productId)) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const idx = db.wishlists.findIndex(
    (w) => w.ownerKey === ownerKey && w.product_id === productId
  );
  let wishlisted = false;
  if (idx !== -1) {
    db.wishlists.splice(idx, 1);
  } else {
    db.wishlists.push({
      id: db.nextId.wishlists++,
      ownerKey,
      product_id: productId,
      createdAt: new Date(),
    });
    wishlisted = true;
  }

  const productIds = db.wishlists
    .filter((w) => w.ownerKey === ownerKey)
    .map((w) => w.product_id);
  const products = db.products
    .filter((p) => productIds.includes(p.id))
    .map(serializeProduct);
  res.json({ wishlisted, productIds, products });
});

// ==========================================
// CHECKOUT & ORDER TRACKING APIs
// ==========================================

function formatOrderResponse(order: (typeof db.orders)[number]) {
  const items = db.orderDetails
    .filter((d) => d.order_id === order.order_id)
    .map((d) => ({
      ...d,
      imageUrl: resolveImageUrl(d.img_name),
      lineTotal: d.unitPrice * d.qty,
    }));
  return {
    ...order,
    items,
  };
}

app.post('/api/orders/checkout', (req: Request, res: Response) => {
  const ownerKey = getOwnerKey(req);
  const {
    customerName,
    customerEmail,
    phone,
    address,
    city,
    region,
    postalCode,
    deliveryMethod = 'standard',
    paymentMethod,
    promoCode,
    idempotencyKey,
  } = req.body || {};

  // Prevent duplicate submission
  if (idempotencyKey) {
    const existingOrder = db.orders.find(
      (o) => o.idempotencyKey === String(idempotencyKey) && o.ownerKey === ownerKey
    );
    if (existingOrder) {
      return res.json({ order: formatOrderResponse(existingOrder) });
    }
  }

  const cleanName = String(customerName || '').trim();
  const cleanEmail = String(customerEmail || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanAddress = String(address || '').trim();
  const cleanCity = String(city || '').trim();
  const cleanRegion = String(region || '').trim();
  const cleanPostal = String(postalCode || '').trim();

  if (
    !cleanName ||
    !cleanEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
    !cleanPhone ||
    !cleanAddress ||
    !cleanCity ||
    !cleanRegion
  ) {
    return res.status(400).json({
      error: 'Please complete all required customer and shipping fields with a valid email.',
    });
  }

  const validDelivery =
    deliveryMethod === 'express' || deliveryMethod === 'pickup'
      ? deliveryMethod
      : 'standard';

  const allowedPayments: PaymentMethod[] = [
    'Cash On Delivery',
    'Bank Transfer',
    'Card Verification',
  ];
  if (!allowedPayments.includes(paymentMethod)) {
    return res.status(400).json({ error: 'Please select a valid payment method.' });
  }

  const summary = computeCartSummary(ownerKey, validDelivery, promoCode);
  if (summary.items.length === 0) {
    return res.status(400).json({ error: 'Your shopping cart is empty.' });
  }

  // Verify live inventory for every line item before mutating
  for (const item of summary.items) {
    const variant = db.productDetails.find(
      (d) => d.product_id === item.product_id && d.color === item.color
    );
    if (!variant || variant.stock_qty < item.qty) {
      return res.status(409).json({
        error: `Insufficient stock for ${item.name} (${item.color}). Available: ${variant?.stock_qty ?? 0}.`,
      });
    }
  }

  // Atomically decrement inventory and increment salesCount
  for (const item of summary.items) {
    const variant = db.productDetails.find(
      (d) => d.product_id === item.product_id && d.color === item.color
    );
    if (variant) {
      variant.stock_qty -= item.qty;
    }
    const product = db.products.find((p) => p.id === item.product_id);
    if (product) {
      product.salesCount += item.qty;
      product.stockqty = getProductTotalStock(product.id);
    }
  }

  // Honest payment status: never simulate a verified paid response without external processor confirmation
  const paymentStatus: PaymentStatus =
    paymentMethod === 'Cash On Delivery'
      ? 'pay_on_delivery'
      : paymentMethod === 'Bank Transfer'
        ? 'awaiting_transfer'
        : 'pending_verification';

  const orderId = `ORD-${1000 + db.nextId.orders}`;
  const now = new Date();
  const newOrder = {
    id: db.nextId.orders++,
    user_id: req.session.user?.id ?? null,
    ownerKey,
    order_id: orderId,
    idempotencyKey: idempotencyKey ? String(idempotencyKey) : undefined,
    customerName: cleanName,
    customerEmail: cleanEmail,
    phone_number: cleanPhone,
    address: cleanAddress,
    city: cleanCity,
    region: cleanRegion,
    postalCode: cleanPostal,
    deliveryMethod: validDelivery,
    shippingCost: summary.shippingCost,
    subtotal: summary.subtotal,
    discountAmount: summary.discountAmount,
    taxAmount: summary.taxAmount,
    totalAmount: summary.totalAmount,
    promoCode: summary.appliedPromo?.code,
    order_status: 'pending' as OrderStatus,
    payment: paymentMethod as PaymentMethod,
    paymentStatus,
    createdAt: now,
    updatedAt: now,
  };
  db.orders.push(newOrder);

  for (const item of summary.items) {
    const product = db.products.find((p) => p.id === item.product_id);
    db.orderDetails.push({
      id: db.nextId.orderDetails++,
      order_id: orderId,
      product_id: item.product_id,
      productName: item.name,
      unitPrice: item.unitPrice,
      color: item.color,
      qty: item.qty,
      img_name: product?.img_name || 'Alienware.png',
      createdAt: now,
    });
  }

  // Clear owner's cart
  for (let i = db.carts.length - 1; i >= 0; i--) {
    if (db.carts[i].ownerKey === ownerKey) {
      db.carts.splice(i, 1);
    }
  }

  res.status(201).json({ order: formatOrderResponse(newOrder) });
});

app.get('/api/orders', (req: Request, res: Response) => {
  const user = req.session.user;
  const ownerKey = getOwnerKey(req);
  const matching = db.orders
    .filter((o) =>
      user ? o.user_id === user.id || o.ownerKey === ownerKey : o.ownerKey === ownerKey
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map(formatOrderResponse);
  res.json({ orders: matching });
});

app.get('/api/orders/track', (req: Request, res: Response) => {
  const orderId = String(req.query.orderId || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!orderId || !email) {
    return res.status(400).json({ error: 'Order number and email address are required.' });
  }
  const found = db.orders.find(
    (o) =>
      o.order_id.toUpperCase() === orderId &&
      o.customerEmail.toLowerCase() === email
  );
  if (!found) {
    return res.status(404).json({ error: 'No matching order was found.' });
  }
  res.json({ order: formatOrderResponse(found) });
});

app.post('/api/orders/:orderId/cancel', (req: Request, res: Response) => {
  const orderId = String(req.params.orderId);
  const ownerKey = getOwnerKey(req);
  const user = req.session.user;

  const order = db.orders.find(
    (o) =>
      o.order_id === orderId &&
      (o.ownerKey === ownerKey || (user && o.user_id === user.id))
  );
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  if (order.order_status !== 'pending' && order.order_status !== 'confirmed') {
    return res
      .status(400)
      .json({ error: 'Only pending or confirmed orders can be cancelled.' });
  }

  order.order_status = 'cancelled';
  order.updatedAt = new Date();

  // Restore stock
  const details = db.orderDetails.filter((d) => d.order_id === order.order_id);
  for (const d of details) {
    const variant = db.productDetails.find(
      (v) => v.product_id === d.product_id && v.color === d.color
    );
    if (variant) variant.stock_qty += d.qty;
    const product = db.products.find((p) => p.id === d.product_id);
    if (product) product.stockqty = getProductTotalStock(product.id);
  }

  res.json({ order: formatOrderResponse(order) });
});

// ==========================================
// CUSTOMER AUTH & ACCOUNT APIs
// ==========================================

app.get('/api/auth/me', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.json({ user: null });
  }
  const fullUser = db.users.find((u) => u.id === req.session.user!.id);
  if (!fullUser) {
    delete req.session.user;
    return res.json({ user: null });
  }
  res.json({
    user: {
      id: fullUser.id,
      name: fullUser.name,
      email: fullUser.email,
      phone: fullUser.phone || '',
      addresses: fullUser.addresses,
      createdAt: fullUser.createdAt,
    },
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const guestKey = req.session.guestId ? `guest:${req.session.guestId}` : null;
  req.session.user = { id: user.id, name: user.name, email: user.email };
  if (guestKey) {
    mergeGuestDataToUser(guestKey, user.id);
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      addresses: user.addresses,
    },
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const passwordConfirmation = String(req.body?.password_confirmation || '');

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (password !== passwordConfirmation) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }
  if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newUser = {
    id: db.nextId.users++,
    name,
    email,
    phone: '',
    password: bcrypt.hashSync(password, 10),
    addresses: [],
    createdAt: new Date(),
  };
  db.users.push(newUser);

  const guestKey = req.session.guestId ? `guest:${req.session.guestId}` : null;
  req.session.user = { id: newUser.id, name: newUser.name, email: newUser.email };
  if (guestKey) {
    mergeGuestDataToUser(guestKey, newUser.id);
  }

  res.status(201).json({
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: '',
      addresses: [],
    },
  });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  delete req.session.user;
  res.json({ ok: true });
});

app.put('/api/account/profile', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  const user = db.users.find((u) => u.id === req.session.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const phone = String(req.body?.phone || '').trim();
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }
  if (
    db.users.some(
      (u) => u.id !== user.id && u.email.toLowerCase() === email.toLowerCase()
    )
  ) {
    return res.status(409).json({ error: 'Email is already in use.' });
  }

  user.name = name;
  user.email = email;
  user.phone = phone;
  req.session.user = { id: user.id, name: user.name, email: user.email };

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      addresses: user.addresses,
    },
  });
});

app.put('/api/account/password', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  const user = db.users.find((u) => u.id === req.session.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (!bcrypt.compareSync(currentPassword, user.password)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  user.password = bcrypt.hashSync(newPassword, 10);
  res.json({ ok: true });
});

app.post('/api/account/addresses', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  const user = db.users.find((u) => u.id === req.session.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const { label, recipient, phone, address, city, region, postalCode, isDefault } =
    req.body || {};
  if (!label || !recipient || !phone || !address || !city || !region) {
    return res.status(400).json({ error: 'Please complete all required address fields.' });
  }

  if (isDefault) {
    user.addresses.forEach((a) => (a.isDefault = false));
  }

  const newAddr = {
    id: db.nextId.addresses++,
    label: String(label).trim(),
    recipient: String(recipient).trim(),
    phone: String(phone).trim(),
    address: String(address).trim(),
    city: String(city).trim(),
    region: String(region).trim(),
    postalCode: String(postalCode || '').trim(),
    isDefault: Boolean(isDefault) || user.addresses.length === 0,
  };
  user.addresses.push(newAddr);
  res.status(201).json({ addresses: user.addresses });
});

app.delete('/api/account/addresses/:id', (req: Request, res: Response) => {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Sign in required.' });
  }
  const user = db.users.find((u) => u.id === req.session.user!.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const id = Number.parseInt(String(req.params.id), 10);
  user.addresses = user.addresses.filter((a) => a.id !== id);
  res.json({ addresses: user.addresses });
});

app.post('/api/contact', (req: Request, res: Response) => {
  const name = String(req.body?.name || req.session.user?.name || '').trim();
  const email = String(req.body?.email || req.session.user?.email || '').trim();
  const subject = String(req.body?.subject || 'General Inquiry').trim();
  const msg = String(req.body?.msg || '').trim();

  if (!name || !email || !msg) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }

  db.messages.push({
    id: db.nextId.messages++,
    user: req.session.user?.id ?? null,
    senderName: name,
    senderEmail: email,
    subject,
    msg,
    createdAt: new Date(),
  });
  res.status(201).json({ ok: true, message: 'Message sent successfully.' });
});

// ==========================================
// ADMIN APIs
// ==========================================

app.get('/api/admin/me', (req: Request, res: Response) => {
  res.json({ admin: req.session.admin || null });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const admin = db.admins.find((a) => a.email.toLowerCase() === email);
  if (!admin || !bcrypt.compareSync(password, admin.password)) {
    return res.status(401).json({ error: 'Invalid admin email or password.' });
  }
  req.session.admin = { id: admin.id, name: admin.name, email: admin.email };
  res.json({ admin: req.session.admin });
});

app.post('/api/admin/logout', (req: Request, res: Response) => {
  delete req.session.admin;
  res.json({ ok: true });
});

app.get('/api/admin/dashboard', requireAdminApi, (_req: Request, res: Response) => {
  const nonCancelled = db.orders.filter((o) => o.order_status !== 'cancelled');
  const totalRevenue = nonCancelled.reduce((s, o) => s + o.totalAmount, 0);
  const pendingOrders = db.orders.filter(
    (o) => o.order_status === 'pending' || o.order_status === 'processing'
  ).length;
  const totalStock = db.productDetails.reduce((s, d) => s + d.stock_qty, 0);

  // Build 7-day trend series
  const daySeries: Array<{ label: string; revenue: number; orders: number }> = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dayOrders = nonCancelled.filter(
      (o) => new Date(o.createdAt).toDateString() === d.toDateString()
    );
    daySeries.push({
      label,
      revenue: dayOrders.reduce((s, o) => s + o.totalAmount, 0),
      orders: dayOrders.length,
    });
  }

  const recentOrders = [...db.orders]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 6)
    .map(formatOrderResponse);

  res.json({
    kpis: {
      users: db.users.length,
      pendingOrders,
      totalOrders: db.orders.length,
      totalRevenue,
      messages: db.messages.length,
      totalStock,
      productsCount: db.products.length,
    },
    daySeries,
    recentOrders,
  });
});

app.get('/api/admin/orders', requireAdminApi, (req: Request, res: Response) => {
  const statusFilter = String(req.query.status || 'all').toLowerCase();
  let orders = [...db.orders].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
  if (statusFilter !== 'all') {
    orders = orders.filter((o) => o.order_status === statusFilter);
  }
  res.json({ orders: orders.map(formatOrderResponse) });
});

app.patch(
  '/api/admin/orders/:orderId/status',
  requireAdminApi,
  (req: Request, res: Response) => {
    const orderId = String(req.params.orderId);
    const order = db.orders.find((o) => o.order_id === orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const validStatuses: OrderStatus[] = [
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
    ];
    const nextStatus = req.body?.order_status as OrderStatus | undefined;
    const nextPaymentStatus = req.body?.paymentStatus as PaymentStatus | undefined;

    if (nextStatus && validStatuses.includes(nextStatus)) {
      order.order_status = nextStatus;
    }
    if (
      nextPaymentStatus &&
      ['pay_on_delivery', 'awaiting_transfer', 'pending_verification', 'verified'].includes(
        nextPaymentStatus
      )
    ) {
      order.paymentStatus = nextPaymentStatus;
    }
    order.updatedAt = new Date();
    res.json({ order: formatOrderResponse(order) });
  }
);

app.get('/api/admin/products', requireAdminApi, (req: Request, res: Response) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const rows = db.productDetails
    .map((detail) => {
      const product = db.products.find((p) => p.id === detail.product_id);
      if (!product) return null;
      return {
        pd_id: detail.id,
        product_id: product.id,
        name: product.name,
        category: product.category,
        brand: product.brand,
        price: product.price,
        originalPrice: product.originalPrice,
        imageUrl: resolveImageUrl(product.img_name),
        color: detail.color,
        hex: detail.hex,
        stock_qty: detail.stock_qty,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .filter(
      (r) =>
        !query ||
        r.name.toLowerCase().includes(query) ||
        r.category.toLowerCase().includes(query) ||
        r.brand.toLowerCase().includes(query) ||
        r.color.toLowerCase().includes(query)
    );

  res.json({
    variants: rows,
    products: db.products.map(serializeProduct),
  });
});

app.post(
  '/api/admin/products',
  requireAdminApi,
  upload.single('img_name'),
  (req: Request, res: Response) => {
    const name = String(req.body?.name || '').trim();
    const category = String(req.body?.category || '').trim();
    const brand = String(req.body?.brand || '').trim();
    const color = String(req.body?.color || '').trim();
    const hex = String(req.body?.hex || '#111827').trim();
    const price = Number.parseInt(String(req.body?.price || '0'), 10);
    const originalPriceRaw = req.body?.originalPrice
      ? Number.parseInt(String(req.body.originalPrice), 10)
      : null;
    const stock_qty = Number.parseInt(String(req.body?.stock_qty || '0'), 10);
    const description = String(req.body?.description || '').trim();

    if (!name || !category || !brand || !color || Number.isNaN(price) || price <= 0) {
      return res.status(400).json({ error: 'Name, category, brand, color, and valid price are required.' });
    }

    const imgName = req.file ? req.file.filename : 'Alienware.png';
    const imgUrl = resolveImageUrl(imgName);
    const pid = db.nextId.products++;
    const now = new Date();

    const product: Product = {
      id: pid,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category,
      brand,
      price,
      originalPrice:
        originalPriceRaw && originalPriceRaw > price ? originalPriceRaw : null,
      rating: 4.8,
      reviewCount: 0,
      salesCount: 0,
      description:
        description ||
        `${brand} ${name} engineered for high-reliability performance and precision design.`,
      specs: {
        processor: String(req.body?.processor || 'Intel Core Ultra 7'),
        memory: String(req.body?.memory || '16GB DDR5'),
        storage: String(req.body?.storage || '1TB NVMe SSD'),
        display: String(req.body?.display || '14.5" QHD+ Anti-Glare'),
        graphics: String(req.body?.graphics || 'Integrated / Discrete GPU'),
        weight: String(req.body?.weight || '1.75 kg'),
      },
      img_name: imgName,
      gallery: [imgUrl],
      isBestSeller: false,
      isNewArrival: true,
      isTrending: true,
      isRecommended: false,
      stockqty: Math.max(0, stock_qty || 0),
      createdAt: now,
    };
    db.products.push(product);

    const detail = {
      id: db.nextId.productDetails++,
      product_id: pid,
      color,
      hex,
      stock_qty: Math.max(0, stock_qty || 0),
      createdAt: now,
    };
    db.productDetails.push(detail);

    res.status(201).json({ product: serializeProduct(product), variant: detail });
  }
);

app.post(
  '/api/admin/products/:id/variants',
  requireAdminApi,
  (req: Request, res: Response) => {
    const pid = Number.parseInt(String(req.params.id), 10);
    const product = db.products.find((p) => p.id === pid);
    if (!product) return res.status(404).json({ error: 'Product not found.' });

    const color = String(req.body?.color || '').trim();
    const hex = String(req.body?.hex || '#111827').trim();
    const stock_qty = Number.parseInt(String(req.body?.stock_qty || '0'), 10);
    if (!color || Number.isNaN(stock_qty) || stock_qty < 0) {
      return res.status(400).json({ error: 'Color and non-negative quantity are required.' });
    }

    const detail = {
      id: db.nextId.productDetails++,
      product_id: pid,
      color,
      hex,
      stock_qty,
      createdAt: new Date(),
    };
    db.productDetails.push(detail);
    product.stockqty = getProductTotalStock(pid);
    res.status(201).json({ variant: detail });
  }
);

app.put(
  '/api/admin/products/:pid/variants/:pdId',
  requireAdminApi,
  (req: Request, res: Response) => {
    const pid = Number.parseInt(String(req.params.pid), 10);
    const pdId = Number.parseInt(String(req.params.pdId), 10);

    const product = db.products.find((p) => p.id === pid);
    const detail = db.productDetails.find(
      (d) => d.product_id === pid && d.id === pdId
    );
    if (!product || !detail) {
      return res.status(404).json({ error: 'Product variant not found.' });
    }

    if (req.body?.name) product.name = String(req.body.name).trim();
    if (req.body?.category) product.category = String(req.body.category).trim();
    if (req.body?.brand) product.brand = String(req.body.brand).trim();
    if (req.body?.price !== undefined) {
      const p = Number.parseInt(String(req.body.price), 10);
      if (!Number.isNaN(p) && p > 0) product.price = p;
    }
    if (req.body?.color) detail.color = String(req.body.color).trim();
    if (req.body?.hex) detail.hex = String(req.body.hex).trim();
    if (req.body?.stock_qty !== undefined) {
      const q = Number.parseInt(String(req.body.stock_qty), 10);
      if (!Number.isNaN(q) && q >= 0) detail.stock_qty = q;
    }
    product.stockqty = getProductTotalStock(pid);
    res.json({ product: serializeProduct(product), variant: detail });
  }
);

app.delete(
  '/api/admin/products/:pid/variants/:pdId',
  requireAdminApi,
  (req: Request, res: Response) => {
    const pid = Number.parseInt(String(req.params.pid), 10);
    const pdId = Number.parseInt(String(req.params.pdId), 10);
    const idx = db.productDetails.findIndex(
      (d) => d.product_id === pid && d.id === pdId
    );
    if (idx === -1) {
      return res.status(404).json({ error: 'Variant not found.' });
    }
    db.productDetails.splice(idx, 1);
    const product = db.products.find((p) => p.id === pid);
    if (product) product.stockqty = getProductTotalStock(pid);
    res.json({ ok: true });
  }
);

app.get('/api/admin/customers', requireAdminApi, (_req: Request, res: Response) => {
  const customers = db.users.map((u) => {
    const userOrders = db.orders.filter((o) => o.user_id === u.id);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '-',
      ordersCount: userOrders.length,
      totalSpent: userOrders
        .filter((o) => o.order_status !== 'cancelled')
        .reduce((s, o) => s + o.totalAmount, 0),
      createdAt: u.createdAt,
    };
  });
  res.json({ customers });
});

app.delete('/api/admin/customers/:id', requireAdminApi, (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Customer not found.' });
  db.users.splice(idx, 1);
  res.json({ ok: true });
});

app.get('/api/admin/messages', requireAdminApi, (_req: Request, res: Response) => {
  const messages = [...db.messages].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
  res.json({ messages });
});

app.delete('/api/admin/messages/:id', requireAdminApi, (req: Request, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const idx = db.messages.findIndex((m) => m.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Message not found.' });
  db.messages.splice(idx, 1);
  res.json({ ok: true });
});

app.post('/api/admin/accounts', requireAdminApi, (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (db.admins.some((a) => a.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: 'Admin email already exists.' });
  }
  const newAdmin = {
    id: db.nextId.admins++,
    name,
    email,
    password: bcrypt.hashSync(password, 10),
    createdAt: new Date(),
  };
  db.admins.push(newAdmin);
  res.status(201).json({ admin: { id: newAdmin.id, name: newAdmin.name, email: newAdmin.email } });
});

app.put('/api/admin/profile', requireAdminApi, (req: Request, res: Response) => {
  const target = db.admins.find((a) => a.id === req.session.admin!.id);
  if (!target) return res.status(404).json({ error: 'Admin not found.' });

  const name = String(req.body?.name || target.name).trim();
  const email = String(req.body?.email || target.email).trim();
  const password = String(req.body?.password || '');
  target.name = name;
  target.email = email;
  if (password) {
    target.password = bcrypt.hashSync(password, 10);
  }
  req.session.admin = { id: target.id, name: target.name, email: target.email };
  res.json({ admin: req.session.admin });
});

// ==========================================
// VITE DEV MIDDLEWARE / PRODUCTION SPA
// ==========================================

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
