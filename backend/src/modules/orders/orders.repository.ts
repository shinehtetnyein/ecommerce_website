import type { Order as PrismaOrder, OrderItem as PrismaOrderItem, Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import type {
  DeliveryMethod,
  Order,
  OrderItem,
  OrderStatus,
  PaginationMeta,
  PaymentMethod,
  PaymentStatus,
} from '../../shared/types/index.js';
import { buildPaginationMeta, resolveImageUrl, toIsoString } from '../../shared/utils/helpers.js';
import { paymentsService } from '../payments/payments.service.js';

type PrismaOrderWithItems = PrismaOrder & {
  items: PrismaOrderItem[];
};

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
  created_at: Date;
}

export type OrderWithOwner = Order & {
  ownerKey: string;
  rawItems: OrderItemRecord[];
};

function mapOrder(row: PrismaOrderWithItems): OrderWithOwner {
  const rawItems: OrderItemRecord[] = row.items.map((it) => ({
    id: it.id,
    order_pk: it.orderPk,
    order_code: it.orderCode,
    product_id: it.productId,
    variant_id: it.variantId,
    product_name: it.productName,
    unit_price: it.unitPrice,
    color: it.color,
    qty: it.qty,
    img_name: it.imgName,
    created_at: it.createdAt,
  }));

  const items: OrderItem[] = rawItems.map((it) => ({
    id: it.id,
    order_id: it.order_code,
    product_id: it.product_id,
    productName: it.product_name,
    unitPrice: it.unit_price,
    color: it.color,
    qty: it.qty,
    img_name: it.img_name,
    imageUrl: resolveImageUrl(it.img_name),
    lineTotal: it.unit_price * it.qty,
    createdAt: toIsoString(it.created_at),
  }));

  return {
    id: row.id,
    user_id: row.userId,
    ownerKey: row.ownerKey,
    order_id: row.orderCode,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    phone_number: row.phoneNumber,
    address: row.address,
    city: row.city,
    region: row.region,
    postalCode: row.postalCode,
    deliveryMethod: row.deliveryMethod as DeliveryMethod,
    shippingCost: row.shippingCost,
    subtotal: row.subtotal,
    discountAmount: row.discountAmount,
    taxAmount: row.taxAmount,
    totalAmount: row.totalAmount,
    promoCode: row.promoCode ?? undefined,
    order_status: row.orderStatus as OrderStatus,
    payment: paymentsService.fromPrismaPaymentMethod(row.paymentMethod),
    paymentStatus: row.paymentStatus as PaymentStatus,
    items,
    rawItems,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

export function toPublicOrder(order: OrderWithOwner): Order {
  const { ownerKey: _owner, rawItems: _raw, ...rest } = order;
  return rest;
}

const ORDER_INCLUDE = {
  items: { orderBy: { id: 'asc' as const } },
};

export const ordersRepository = {
  async findByIdempotencyKey(
    ownerKey: string,
    idempotencyKey: string,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<OrderWithOwner | null> {
    const row = await txClient.order.findFirst({
      where: { ownerKey, idempotencyKey },
      include: ORDER_INCLUDE,
    });
    return row ? mapOrder(row) : null;
  },

  async createOrderWithItems(
    input: {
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
    },
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<OrderWithOwner> {
    const tempCode = `ORD-TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date();

    const created = await txClient.order.create({
      data: {
        orderCode: tempCode,
        userId: input.userId,
        ownerKey: input.ownerKey,
        idempotencyKey: input.idempotencyKey ?? null,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        phoneNumber: input.phoneNumber,
        address: input.address,
        city: input.city,
        region: input.region,
        postalCode: input.postalCode,
        deliveryMethod: input.deliveryMethod,
        shippingCost: input.shippingCost,
        subtotal: input.subtotal,
        discountAmount: input.discountAmount,
        taxAmount: input.taxAmount,
        totalAmount: input.totalAmount,
        promoCode: input.promoCode ?? null,
        orderStatus: input.orderStatus,
        paymentMethod: paymentsService.toPrismaPaymentMethod(input.paymentMethod),
        paymentStatus: input.paymentStatus,
        createdAt: now,
        updatedAt: now,
      },
    });

    const orderCode = `ORD-${1000 + created.id}`;
    await txClient.order.update({
      where: { id: created.id },
      data: { orderCode },
    });

    await txClient.orderItem.createMany({
      data: input.items.map((item) => ({
        orderPk: created.id,
        orderCode,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        unitPrice: item.unitPrice,
        color: item.color,
        qty: item.qty,
        imgName: item.imgName,
        createdAt: now,
      })),
    });

    const full = await txClient.order.findUnique({
      where: { id: created.id },
      include: ORDER_INCLUDE,
    });
    return mapOrder(full!);
  },

  async findByCodeAndEmail(orderCode: string, email: string): Promise<OrderWithOwner | null> {
    const row = await prisma.order.findFirst({
      where: {
        orderCode: orderCode.trim().toUpperCase(),
        customerEmail: email.trim().toLowerCase(),
      },
      include: ORDER_INCLUDE,
    });
    return row ? mapOrder(row) : null;
  },

  async findByCode(
    orderCode: string,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<OrderWithOwner | null> {
    const row = await txClient.order.findUnique({
      where: { orderCode },
      include: ORDER_INCLUDE,
    });
    return row ? mapOrder(row) : null;
  },

  async findAll(statusFilter = 'all'): Promise<OrderWithOwner[]> {
    const clean = statusFilter.toLowerCase();
    const rows = await prisma.order.findMany({
      where: clean === 'all' ? {} : { orderStatus: clean as OrderStatus },
      include: ORDER_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(mapOrder);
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
    const andConditions: Prisma.OrderWhereInput[] = [];

    if (options.scopeOwnerOnly) {
      if (options.userId !== null && options.userId !== undefined) {
        andConditions.push({
          OR: [{ userId: options.userId }, { ownerKey: options.ownerKey || '' }],
        });
      } else {
        andConditions.push({ ownerKey: options.ownerKey || '' });
      }
    }

    if (options.status && options.status.toLowerCase() !== 'all') {
      andConditions.push({ orderStatus: options.status.toLowerCase() as OrderStatus });
    }

    if (options.paymentStatus && options.paymentStatus.toLowerCase() !== 'all') {
      andConditions.push({
        paymentStatus: options.paymentStatus.toLowerCase() as PaymentStatus,
      });
    }

    if (options.q && options.q.trim() !== '') {
      const term = options.q.trim();
      andConditions.push({
        OR: [
          { orderCode: { contains: term } },
          { customerName: { contains: term } },
          { customerEmail: { contains: term } },
          { items: { some: { productName: { contains: term } } } },
        ],
      });
    }

    const where: Prisma.OrderWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

    let orderBy: Prisma.OrderOrderByWithRelationInput[] = [
      { createdAt: 'desc' },
      { id: 'desc' },
    ];
    switch (options.sort) {
      case 'oldest':
        orderBy = [{ createdAt: 'asc' }, { id: 'asc' }];
        break;
      case 'total_desc':
        orderBy = [{ totalAmount: 'desc' }, { id: 'desc' }];
        break;
      case 'total_asc':
        orderBy = [{ totalAmount: 'asc' }, { id: 'desc' }];
        break;
    }

    const perPage = options.perPage ?? 10;
    const total = await prisma.order.count({ where });
    const pagination = buildPaginationMeta(total, options.pageParam, perPage);
    const skip = (pagination.currentPage - 1) * perPage;

    const rows = await prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy,
      take: perPage,
      skip,
    });

    return {
      items: rows.map(mapOrder),
      pagination,
    };
  },

  async updateStatus(
    orderCode: string,
    orderStatus?: OrderStatus,
    paymentStatus?: PaymentStatus,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<OrderWithOwner | null> {
    const existing = await txClient.order.findUnique({ where: { orderCode } });
    if (!existing) return null;

    const updated = await txClient.order.update({
      where: { id: existing.id },
      data: {
        orderStatus: orderStatus ?? existing.orderStatus,
        paymentStatus: paymentStatus ?? existing.paymentStatus,
        updatedAt: new Date(),
      },
      include: ORDER_INCLUDE,
    });
    return mapOrder(updated);
  },
};
