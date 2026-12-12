import { prisma } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { Order, OrdersListResponse } from '../../shared/types/index.js';
import { normalizePageParams } from '../../shared/utils/helpers.js';
import { checkoutService, type CheckoutInput } from '../checkout/checkout.service.js';
import { productsRepository } from '../products/products.repository.js';
import { ordersRepository, toPublicOrder } from './orders.repository.js';

export const ordersService = {
  checkout(input: CheckoutInput): Promise<Order> {
    return checkoutService.placeOrder(input);
  },

  async listCustomerOrders(
    userId: number | null,
    ownerKey: string,
    options: { q?: string; status?: string; sort?: string; page?: unknown; limit?: unknown } = {}
  ): Promise<OrdersListResponse> {
    const { page, perPage } = normalizePageParams(options.page, options.limit, 10, 50);
    const result = await ordersRepository.findPaged({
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
    const found = await ordersRepository.findByCodeAndEmail(orderId, email);
    if (!found) {
      throw new AppError(404, 'No matching order was found.');
    }
    return toPublicOrder(found);
  },

  async cancelOrder(orderCode: string, ownerKey: string, userId: number | null): Promise<Order> {
    return prisma.$transaction(async (tx) => {
      const order = await ordersRepository.findByCode(orderCode, tx);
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
        await productsRepository.restoreVariantStock(
          item.variant_id,
          item.product_id,
          item.color,
          item.qty,
          tx
        );
      }

      const updated = (await ordersRepository.updateStatus(orderCode, 'cancelled', undefined, tx))!;
      return toPublicOrder(updated);
    });
  },
};
