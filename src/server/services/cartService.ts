import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  TAX_RATE,
} from '../../shared/constants.js';
import type { CartSummary, DeliveryMethod } from '../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import { cartRepository } from '../repositories/cartRepository.js';
import { productRepository } from '../repositories/productRepository.js';

export const cartService = {
  async getSummary(
    ownerKey: string,
    deliveryMethod: DeliveryMethod = 'standard',
    promoCodeInput?: string
  ): Promise<CartSummary> {
    const items = await cartRepository.findItemsByOwner(ownerKey);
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
      const rule = await cartRepository.findPromoByCode(trimmedCode);
      if (!rule) {
        promoError = 'Promo code is invalid or expired.';
      } else if (subtotal < rule.minSubtotal) {
        promoError = `Code ${trimmedCode} requires a subtotal of at least $${rule.minSubtotal}.`;
      } else {
        discountAmount =
          rule.type === 'percent'
            ? Math.round((subtotal * rule.value) / 100)
            : Math.min(rule.value, subtotal);
        appliedPromo = { code: rule.code, label: rule.label };
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    let shippingCost = 0;
    if (items.length > 0) {
      if (deliveryMethod === 'express') {
        shippingCost = EXPRESS_SHIPPING_FEE;
      } else if (deliveryMethod === 'standard') {
        shippingCost = discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
      }
    }

    const taxAmount = Math.round(discountedSubtotal * TAX_RATE);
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
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      taxAmount,
      totalAmount,
    };
  },

  async addItem(
    ownerKey: string,
    userId: number | null,
    productId: number,
    requestedColor: string,
    qty: number
  ): Promise<CartSummary> {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    const variant = requestedColor
      ? product.variants.find((v) => v.color === requestedColor)
      : product.variants.find((v) => v.stock_qty > 0) || product.variants[0];

    if (!variant) {
      throw new AppError(400, 'Selected configuration is unavailable.');
    }
    if (Number.isNaN(qty) || qty < 1) {
      throw new AppError(400, 'Quantity must be at least 1.');
    }
    if (variant.stock_qty < 1) {
      throw new AppError(409, `${product.name} (${variant.color}) is out of stock.`);
    }

    const existing = await cartRepository.findItemByOwnerAndVariant(ownerKey, variant.id);
    const nextQty = (existing ? existing.qty : 0) + qty;
    if (nextQty > variant.stock_qty) {
      throw new AppError(
        409,
        `Only ${variant.stock_qty} unit(s) available for ${product.name} (${variant.color}).`
      );
    }

    await cartRepository.upsertItem(ownerKey, userId, productId, variant.id, nextQty);
    return this.getSummary(ownerKey);
  },

  async updateItemQty(
    ownerKey: string,
    cartItemId: number,
    qty: number,
    deliveryMethod: DeliveryMethod,
    promoCode?: string
  ): Promise<CartSummary> {
    const item = await cartRepository.findItemById(cartItemId, ownerKey);
    if (!item) {
      throw new AppError(404, 'Cart item not found.');
    }
    if (Number.isNaN(qty) || qty < 1) {
      throw new AppError(400, 'Quantity must be at least 1.');
    }

    const variant = await productRepository.findVariantById(item.variant_id);
    if (variant && qty > variant.stock_qty) {
      throw new AppError(409, `Only ${variant.stock_qty} unit(s) available in stock.`);
    }

    await cartRepository.updateItemQty(cartItemId, ownerKey, qty);
    return this.getSummary(ownerKey, deliveryMethod, promoCode);
  },

  async removeItem(ownerKey: string, cartItemId: number): Promise<CartSummary> {
    const deleted = await cartRepository.deleteItem(cartItemId, ownerKey);
    if (!deleted) {
      throw new AppError(404, 'Cart item not found.');
    }
    return this.getSummary(ownerKey);
  },
};
