import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from '../../shared/constants/index.js';
import type { DeliveryMethod, ShippingOption } from '../../shared/types/index.js';

export const shippingService = {
  calculateShippingCost(
    deliveryMethod: DeliveryMethod,
    discountedSubtotal: number,
    hasItems: boolean
  ): number {
    if (!hasItems) return 0;
    if (deliveryMethod === 'express') {
      return EXPRESS_SHIPPING_FEE;
    }
    if (deliveryMethod === 'standard') {
      return discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    }
    return 0;
  },

  getShippingOptions(subtotal = 0): ShippingOption[] {
    const standardCost =
      subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    return [
      {
        method: 'standard',
        label: 'Standard Insured Courier',
        description: `Complimentary on orders $${FREE_SHIPPING_THRESHOLD.toLocaleString()}+`,
        cost: standardCost,
        estimatedDays: '3–5 business days',
      },
      {
        method: 'express',
        label: 'Express Air Priority',
        description: 'Signature-required next-day & 2-day air dispatch',
        cost: EXPRESS_SHIPPING_FEE,
        estimatedDays: '1–2 business days',
      },
      {
        method: 'pickup',
        label: 'Flagship Studio Pickup',
        description: 'Collect in person with complimentary hardware setup',
        cost: 0,
        estimatedDays: 'Same day / next business day',
      },
    ];
  },
};
