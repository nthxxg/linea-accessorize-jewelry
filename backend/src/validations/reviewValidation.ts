import { z } from 'zod';

export const createReviewSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product ID is required'),
    rating: z.number().int().min(1, 'Rating must be 1-5').max(5, 'Rating must be 1-5'),
    comment: z.string().optional(),
    images: z.array(z.string().url('Invalid image URL')).optional(),
  }),
});

export const updateReviewSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    rating: z.number().int().min(1).max(5).optional(),
    comment: z.string().optional(),
    images: z.array(z.string().url('Invalid image URL')).optional(),
  }),
});

export const listReviewsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    minRating: z.string().optional(),
    maxRating: z.string().optional(),
  }),
});
