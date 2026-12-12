import type { DeliveryMethod, OrderStatus, PaymentMethod, PaymentStatus } from '../types/index.js';

export const ORDER_STATUS_VALUES: readonly OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export const PAYMENT_METHOD_VALUES: readonly PaymentMethod[] = [
  'Cash On Delivery',
  'Bank Transfer',
  'Card Verification',
];

export const PAYMENT_STATUS_VALUES: readonly PaymentStatus[] = [
  'pay_on_delivery',
  'awaiting_transfer',
  'pending_verification',
  'verified',
];

export const DELIVERY_METHOD_VALUES: readonly DeliveryMethod[] = [
  'standard',
  'express',
  'pickup',
];

export const FREE_SHIPPING_THRESHOLD = 1000;
export const STANDARD_SHIPPING_FEE = 15;
export const EXPRESS_SHIPPING_FEE = 29;
export const TAX_RATE = 0.05;

export interface PromoRule {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSubtotal: number;
  label: string;
}

export const DEFAULT_PROMO_CODES: readonly PromoRule[] = [
  {
    code: 'STUDIO10',
    type: 'percent',
    value: 10,
    minSubtotal: 1000,
    label: '10% off orders over $1,000',
  },
  {
    code: 'WELCOME50',
    type: 'fixed',
    value: 50,
    minSubtotal: 500,
    label: '$50 welcome credit on orders over $500',
  },
];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pay_on_delivery: 'Pay on Delivery',
  awaiting_transfer: 'Awaiting Bank Transfer',
  pending_verification: 'Pending Card Verification',
  verified: 'Verified',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export * from './permissions.js';
