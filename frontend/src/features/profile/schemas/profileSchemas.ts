import { z } from 'zod';

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z.string().trim().max(40).optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, 'Label is required.'),
  recipient: z.string().trim().min(2, 'Recipient name is required.'),
  phone: z.string().trim().min(4, 'Phone is required.'),
  address: z.string().trim().min(3, 'Street address is required.'),
  city: z.string().trim().min(1, 'City is required.'),
  region: z.string().trim().min(1, 'Region is required.'),
  postalCode: z.string().trim().optional(),
  isDefault: z.boolean().optional(),
});
