import { z } from 'zod';

export const createReviewSchema = z.object({
  author: z.string().trim().min(2, 'Please provide your name.'),
  rating: z.number().min(1).max(5),
  title: z.string().trim().min(2, 'Review title is required.'),
  comment: z.string().trim().min(3, 'Review comment is required.'),
});
