import { z } from 'zod';
import { DELIVERY_METHOD_VALUES, PAYMENT_METHOD_VALUES } from '../../../constants';

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required.'),
  customerEmail: z.string().trim().email('Please enter a valid email address.'),
  phone: z.string().trim().min(4, 'Phone number is required.'),
  address: z.string().trim().min(3, 'Street address is required.'),
  city: z.string().trim().min(1, 'City is required.'),
  region: z.string().trim().min(1, 'State / region is required.'),
  postalCode: z.string().trim().optional(),
  deliveryMethod: z.enum(DELIVERY_METHOD_VALUES as [string, ...string[]]),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES as [string, ...string[]]),
  promoCode: z.string().trim().optional(),
});
