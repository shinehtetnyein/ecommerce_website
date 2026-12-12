import type { DeliveryMethod, Order, PaymentMethod } from '../../types';

export interface CheckoutPayload {
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode?: string;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  idempotencyKey?: string;
}

export interface CheckoutResponse {
  order: Order;
}
