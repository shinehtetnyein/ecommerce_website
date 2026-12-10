import { PAYMENT_METHOD_VALUES } from '../../shared/constants.js';
import type {
  DeliveryMethod,
  Order,
  OrdersListResponse,
  PaymentMethod,
  PaymentStatus,
} from '../../shared/types.js';
import { runInTransaction } from '../db/client.js';
import { AppError } from '../middleware/errorHandler.js';
import { cartRepository } from '../repositories/cartRepository.js';
import { orderRepository, toPublicOrder } from '../repositories/orderRepository.js';
import { productRepository } from '../repositories/productRepository.js';
import { isValidEmail, normalizePageParams } from '../utils/helpers.js';
import { cartService } from './cartService.js';

export interface CheckoutInput {
  ownerKey: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  idempotencyKey?: string;
}

function resolveInitialPaymentStatus(paymentMethod: PaymentMethod): PaymentStatus {
  if (paymentMethod === 'Cash On Delivery') return 'pay_on_delivery';
  if (paymentMethod === 'Bank Transfer') return 'awaiting_transfer';
  return 'pending_verification';
}

export const orderService = {
  async checkout(input: CheckoutInput): Promise<Order> {
    if (!input.userId) {
      throw new AppError(
        401,
        'Only registered users can place orders. Please sign in or create an account.',
        'UNAUTHORIZED'
      );
    }

    if (
      !input.customerName ||
      !input.customerEmail ||
      !isValidEmail(input.customerEmail) ||
      !input.phone ||
      !input.address ||
      !input.city ||
      !input.region
    ) {
      throw new AppError(
        400,
        'Please complete all required customer and shipping fields with a valid email.'
      );
    }

    if (!PAYMENT_METHOD_VALUES.includes(input.paymentMethod)) {
      throw new AppError(400, 'Please select a valid payment method.');
    }

    return runInTransaction(async () => {
      if (input.idempotencyKey) {
        const existing = await orderRepository.findByIdempotencyKey(
          input.ownerKey,
          input.idempotencyKey
        );
        if (existing) {
          return toPublicOrder(existing);
        }
      }

      const summary = await cartService.getSummary(
        input.ownerKey,
        input.deliveryMethod,
        input.promoCode
      );
      if (summary.items.length === 0) {
        throw new AppError(400, 'Your shopping cart is empty.');
      }

      const itemRecords: Array<{
        productId: number;
        variantId: number;
        productName: string;
        unitPrice: number;
        color: string;
        qty: number;
        imgName: string;
      }> = [];

      for (const item of summary.items) {
        const variant = item.variant_id
          ? await productRepository.findVariantById(item.variant_id)
          : await productRepository.findVariantByProductAndColor(item.product_id, item.color);

        if (!variant || variant.stock_qty < item.qty) {
          throw new AppError(
            409,
            `Insufficient stock for ${item.name} (${item.color}). Available: ${variant?.stock_qty ?? 0}.`
          );
        }

        const decremented = await productRepository.decrementVariantStock(variant.id, item.qty);
        if (!decremented) {
          throw new AppError(409, `Insufficient stock for ${item.name} (${item.color}).`);
        }
        await productRepository.incrementSalesCount(item.product_id, item.qty);

        const product = await productRepository.findById(item.product_id);
        itemRecords.push({
          productId: item.product_id,
          variantId: variant.id,
          productName: item.name,
          unitPrice: item.unitPrice,
          color: item.color,
          qty: item.qty,
          imgName: product?.img_name || 'Alienware.png',
        });
      }

      const created = await orderRepository.createOrderWithItems({
        userId: input.userId,
        ownerKey: input.ownerKey,
        idempotencyKey: input.idempotencyKey,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        phoneNumber: input.phone,
        address: input.address,
        city: input.city,
        region: input.region,
        postalCode: input.postalCode,
        deliveryMethod: input.deliveryMethod,
        shippingCost: summary.shippingCost,
        subtotal: summary.subtotal,
        discountAmount: summary.discountAmount,
        taxAmount: summary.taxAmount,
        totalAmount: summary.totalAmount,
        promoCode: summary.appliedPromo?.code,
        orderStatus: 'pending',
        paymentMethod: input.paymentMethod,
        paymentStatus: resolveInitialPaymentStatus(input.paymentMethod),
        items: itemRecords,
      });

      await cartRepository.clearOwnerCart(input.ownerKey);
      return toPublicOrder(created);
    });
  },

  async listCustomerOrders(
    userId: number | null,
    ownerKey: string,
    options: { q?: string; status?: string; sort?: string; page?: unknown; limit?: unknown } = {}
  ): Promise<OrdersListResponse> {
    const { page, perPage } = normalizePageParams(options.page, options.limit, 10, 50);
    const result = await orderRepository.findPaged({
      userId,
      ownerKey,
      scopeOwnerOnly: true,
      q: options.q,
      status: options.status,
      sort: options.sort,
      pageParam: page,
      perPage,
    });
    return {
      orders: result.items.map(toPublicOrder),
      pagination: result.pagination,
    };
  },

  async trackOrder(orderId: string, email: string): Promise<Order> {
    if (!orderId || !email) {
      throw new AppError(400, 'Order number and email address are required.');
    }
    const found = await orderRepository.findByCodeAndEmail(orderId, email);
    if (!found) {
      throw new AppError(404, 'No matching order was found.');
    }
    return toPublicOrder(found);
  },

  async cancelOrder(orderCode: string, ownerKey: string, userId: number | null): Promise<Order> {
    return runInTransaction(async () => {
      const order = await orderRepository.findByCode(orderCode);
      const isOwner =
        order &&
        (order.ownerKey === ownerKey || (userId !== null && order.user_id === userId));

      if (!order || !isOwner) {
        throw new AppError(404, 'Order not found.');
      }

      if (order.order_status !== 'pending' && order.order_status !== 'confirmed') {
        throw new AppError(400, 'Only pending or confirmed orders can be cancelled.');
      }

      for (const item of order.rawItems) {
        await productRepository.restoreVariantStock(
          item.variant_id,
          item.product_id,
          item.color,
          item.qty
        );
      }

      const updated = (await orderRepository.updateStatus(orderCode, 'cancelled', undefined))!;
      return toPublicOrder(updated);
    });
  },
};
