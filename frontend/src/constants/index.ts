import type { DeliveryMethod, OrderStatus, PaymentMethod, PaymentStatus } from '../types';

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

export * from './permissions';
