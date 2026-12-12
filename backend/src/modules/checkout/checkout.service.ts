import { prisma } from '../../config/database.js';
import { PAYMENT_METHOD_VALUES } from '../../shared/constants/index.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { DeliveryMethod, Order, PaymentMethod } from '../../shared/types/index.js';
import { isValidEmail } from '../../shared/utils/helpers.js';
import { cartRepository } from '../cart/cart.repository.js';
import { cartService } from '../cart/cart.service.js';
import { ordersRepository, toPublicOrder } from '../orders/orders.repository.js';
import { paymentsService } from '../payments/payments.service.js';
import { productsRepository } from '../products/products.repository.js';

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

export const checkoutService = {
  async placeOrder(input: CheckoutInput): Promise<Order> {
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

    return prisma.$transaction(async (tx) => {
      if (input.idempotencyKey) {
        const existing = await ordersRepository.findByIdempotencyKey(
          input.ownerKey,
          input.idempotencyKey,
          tx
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
          ? await tx.productVariant.findFirst({
              where: { id: item.variant_id, deletedAt: null },
            })
          : await tx.productVariant.findFirst({
              where: { productId: item.product_id, color: item.color, deletedAt: null },
            });

        if (!variant || variant.stockQty < item.qty) {
          throw new AppError(
            409,
            `Insufficient stock for ${item.name} (${item.color}). Available: ${variant?.stockQty ?? 0}.`
          );
        }

        const decremented = await productsRepository.decrementVariantStock(
          variant.id,
          item.qty,
          tx
        );
        if (!decremented) {
          throw new AppError(409, `Insufficient stock for ${item.name} (${item.color}).`);
        }
        await productsRepository.incrementSalesCount(item.product_id, item.qty, tx);

        const product = await tx.product.findUnique({
          where: { id: item.product_id },
          select: { imgName: true },
        });
        itemRecords.push({
          productId: item.product_id,
          variantId: variant.id,
          productName: item.name,
          unitPrice: item.unitPrice,
          color: item.color,
          qty: item.qty,
          imgName: product?.imgName || 'Alienware.png',
        });
      }

      const created = await ordersRepository.createOrderWithItems(
        {
          userId: input.userId,
          ownerKey: input.ownerKey,
          idempotencyKey: input.idempotencyKey,
          customerName: input.customerName,
          customerEmail: input.customerEmail.trim().toLowerCase(),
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
          paymentStatus: paymentsService.resolveInitialPaymentStatus(input.paymentMethod),
          items: itemRecords,
        },
        tx
      );

      await cartRepository.clearOwnerCart(input.ownerKey, tx);
      return toPublicOrder(created);
    });
  },
};
