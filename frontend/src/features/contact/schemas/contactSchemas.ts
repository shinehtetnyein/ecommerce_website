import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please provide your name.'),
  email: z.string().trim().email('Please provide a valid email address.'),
  subject: z.string().trim().max(255).optional(),
  msg: z.string().trim().min(5, 'Message must be at least 5 characters.'),
});
