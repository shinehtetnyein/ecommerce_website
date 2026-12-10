import type {
  DeliveryMethod,
  Order,
  OrderItem,
  OrderStatus,
  PaginationMeta,
  PaymentMethod,
  PaymentStatus,
} from '../../shared/types.js';
import {
  executeSql,
  queryOne,
  queryRows,
  toIsoString,
  toMySqlDatetime,
} from '../db/client.js';
import { buildPaginationMeta, resolveImageUrl } from '../utils/helpers.js';

interface OrderRow {
  id: number;
  order_code: string;
  user_id: number | null;
  owner_key: string;
  idempotency_key: string | null;
  customer_name: string;
  customer_email: string;
  phone_number: string;
  address: string;
  city: string;
  region: string;
  postal_code: string;
  delivery_method: DeliveryMethod;
  shipping_cost: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  promo_code: string | null;
  order_status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface OrderItemRecord {
  id: number;
  order_pk: number;
  order_code: string;
  product_id: number | null;
  variant_id: number | null;
  product_name: string;
  unit_price: number;
  color: string;
  qty: number;
  img_name: string;
  created_at: Date | string;
}

export type OrderWithOwner = Order & {
  ownerKey: string;
  rawItems: OrderItemRecord[];
};

async function hydrateOrders(rows: OrderRow[]): Promise<OrderWithOwner[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(', ');

  const itemRows = await queryRows<OrderItemRecord>(
    `SELECT * FROM order_items WHERE order_pk IN (${placeholders}) ORDER BY id ASC`,
    ids
  );

  const itemsByOrder = new Map<number, OrderItemRecord[]>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.order_pk) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_pk, list);
  }

  return rows.map((row) => {
    const rawItems = itemsByOrder.get(row.id) ?? [];
    const items: OrderItem[] = rawItems.map((it) => {
      const unitPrice = Number(it.unit_price);
      const qty = Number(it.qty);
      return {
        id: it.id,
        order_id: it.order_code,
        product_id: it.product_id,
        productName: it.product_name,
        unitPrice,
        color: it.color,
        qty,
        img_name: it.img_name,
        imageUrl: resolveImageUrl(it.img_name),
        lineTotal: unitPrice * qty,
        createdAt: toIsoString(it.created_at),
      };
    });

    return {
      id: row.id,
      user_id: row.user_id,
      ownerKey: row.owner_key,
      order_id: row.order_code,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      phone_number: row.phone_number,
      address: row.address,
      city: row.city,
      region: row.region,
      postalCode: row.postal_code,
      deliveryMethod: row.delivery_method,
      shippingCost: Number(row.shipping_cost),
      subtotal: Number(row.subtotal),
      discountAmount: Number(row.discount_amount),
      taxAmount: Number(row.tax_amount),
      totalAmount: Number(row.total_amount),
      promoCode: row.promo_code ?? undefined,
      order_status: row.order_status,
      payment: row.payment_method,
      paymentStatus: row.payment_status,
      items,
      rawItems,
      createdAt: toIsoString(row.created_at),
      updatedAt: toIsoString(row.updated_at),
    };
  });
}

export function toPublicOrder(order: OrderWithOwner): Order {
  const { ownerKey: _owner, rawItems: _raw, ...rest } = order;
  return rest;
}

export const orderRepository = {
  async findByIdempotencyKey(
    ownerKey: string,
    idempotencyKey: string
  ): Promise<OrderWithOwner | null> {
    const row = await queryOne<OrderRow>(
      'SELECT * FROM orders WHERE owner_key = ? AND idempotency_key = ?',
      [ownerKey, idempotencyKey]
    );
    if (!row) return null;
    return (await hydrateOrders([row]))[0] ?? null;
  },

  async createOrderWithItems(input: {
    userId: number | null;
    ownerKey: string;
    idempotencyKey?: string;
    customerName: string;
    customerEmail: string;
    phoneNumber: string;
    address: string;
    city: string;
    region: string;
    postalCode: string;
    deliveryMethod: DeliveryMethod;
    shippingCost: number;
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    totalAmount: number;
    promoCode?: string;
    orderStatus: OrderStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    items: Array<{
      productId: number;
      variantId: number;
      productName: string;
      unitPrice: number;
      color: string;
      qty: number;
      imgName: string;
    }>;
  }): Promise<OrderWithOwner> {
    const now = toMySqlDatetime();
    const tempCode = `ORD-TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const orderRes = await executeSql(
      `INSERT INTO orders (
         order_code, user_id, owner_key, idempotency_key,
         customer_name, customer_email, phone_number, address, city, region, postal_code,
         delivery_method, shipping_cost, subtotal, discount_amount, tax_amount, total_amount, promo_code,
         order_status, payment_method, payment_status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tempCode,
        input.userId,
        input.ownerKey,
        input.idempotencyKey ?? null,
        input.customerName,
        input.customerEmail,
        input.phoneNumber,
        input.address,
        input.city,
        input.region,
        input.postalCode,
        input.deliveryMethod,
        input.shippingCost,
        input.subtotal,
        input.discountAmount,
        input.taxAmount,
        input.totalAmount,
        input.promoCode ?? null,
        input.orderStatus,
        input.paymentMethod,
        input.paymentStatus,
        now,
        now,
      ]
    );

    const orderPk = orderRes.insertId;
    const orderCode = `ORD-${1000 + orderPk}`;
    await executeSql('UPDATE orders SET order_code = ? WHERE id = ?', [orderCode, orderPk]);

    for (const item of input.items) {
      await executeSql(
        `INSERT INTO order_items (
           order_pk, order_code, product_id, variant_id, product_name, unit_price, color, qty, img_name, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderPk,
          orderCode,
          item.productId,
          item.variantId,
          item.productName,
          item.unitPrice,
          item.color,
          item.qty,
          item.imgName,
          now,
        ]
      );
    }

    const row = (await queryOne<OrderRow>('SELECT * FROM orders WHERE id = ?', [orderPk]))!;
    return (await hydrateOrders([row]))[0]!;
  },

  async findForUserOrOwner(
    userId: number | null,
    ownerKey: string
  ): Promise<OrderWithOwner[]> {
    const rows =
      userId !== null
        ? await queryRows<OrderRow>(
            'SELECT * FROM orders WHERE user_id = ? OR owner_key = ? ORDER BY created_at DESC, id DESC',
            [userId, ownerKey]
          )
        : await queryRows<OrderRow>(
            'SELECT * FROM orders WHERE owner_key = ? ORDER BY created_at DESC, id DESC',
            [ownerKey]
          );
    return hydrateOrders(rows);
  },

  async findByCodeAndEmail(orderCode: string, email: string): Promise<OrderWithOwner | null> {
    const row = await queryOne<OrderRow>(
      'SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND LOWER(customer_email) = LOWER(?)',
      [orderCode, email]
    );
    if (!row) return null;
    return (await hydrateOrders([row]))[0] ?? null;
  },

  async findByCode(orderCode: string): Promise<OrderWithOwner | null> {
    const row = await queryOne<OrderRow>('SELECT * FROM orders WHERE order_code = ?', [
      orderCode,
    ]);
    if (!row) return null;
    return (await hydrateOrders([row]))[0] ?? null;
  },

  async findAll(statusFilter = 'all'): Promise<OrderWithOwner[]> {
    const clean = statusFilter.toLowerCase();
    const rows =
      clean === 'all'
        ? await queryRows<OrderRow>('SELECT * FROM orders ORDER BY created_at DESC, id DESC')
        : await queryRows<OrderRow>(
            'SELECT * FROM orders WHERE order_status = ? ORDER BY created_at DESC, id DESC',
            [clean]
          );
    return hydrateOrders(rows);
  },

  async findPaged(options: {
    userId?: number | null;
    ownerKey?: string;
    scopeOwnerOnly?: boolean;
    status?: string;
    paymentStatus?: string;
    q?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }): Promise<{ items: OrderWithOwner[]; pagination: PaginationMeta }> {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (options.scopeOwnerOnly) {
      if (options.userId !== null && options.userId !== undefined) {
        conditions.push('(user_id = ? OR owner_key = ?)');
        params.push(options.userId, options.ownerKey || '');
      } else {
        conditions.push('owner_key = ?');
        params.push(options.ownerKey || '');
      }
    }

    if (options.status && options.status.toLowerCase() !== 'all') {
      conditions.push('order_status = ?');
      params.push(options.status.toLowerCase());
    }

    if (options.paymentStatus && options.paymentStatus.toLowerCase() !== 'all') {
      conditions.push('payment_status = ?');
      params.push(options.paymentStatus.toLowerCase());
    }

    if (options.q && options.q.trim() !== '') {
      const like = `%${options.q.trim().toLowerCase()}%`;
      conditions.push(
        `(LOWER(order_code) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_email) LIKE ? OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_pk = orders.id AND LOWER(oi.product_name) LIKE ?))`
      );
      params.push(like, like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let orderBy = 'ORDER BY created_at DESC, id DESC';
    switch (options.sort) {
      case 'oldest':
        orderBy = 'ORDER BY created_at ASC, id ASC';
        break;
      case 'total_desc':
        orderBy = 'ORDER BY total_amount DESC, id DESC';
        break;
      case 'total_asc':
        orderBy = 'ORDER BY total_amount ASC, id DESC';
        break;
    }

    const perPage = options.perPage ?? 10;
    const countRow = await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM orders ${whereClause}`,
      params
    );
    const pagination = buildPaginationMeta(Number(countRow?.total ?? 0), options.pageParam, perPage);
    const offset = (pagination.currentPage - 1) * perPage;
    const rows = await queryRows<OrderRow>(
      `SELECT * FROM orders ${whereClause} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    return {
      items: await hydrateOrders(rows),
      pagination,
    };
  },

  async updateStatus(
    orderCode: string,
    orderStatus?: OrderStatus,
    paymentStatus?: PaymentStatus
  ): Promise<OrderWithOwner | null> {
    const existing = await queryOne<OrderRow>('SELECT * FROM orders WHERE order_code = ?', [
      orderCode,
    ]);
    if (!existing) return null;

    await executeSql(
      'UPDATE orders SET order_status = ?, payment_status = ?, updated_at = ? WHERE id = ?',
      [
        orderStatus ?? existing.order_status,
        paymentStatus ?? existing.payment_status,
        toMySqlDatetime(),
        existing.id,
      ]
    );

    return this.findByCode(orderCode);
  },
};
