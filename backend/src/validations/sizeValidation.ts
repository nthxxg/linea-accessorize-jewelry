import { z } from 'zod';

export const createSizeSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product is required'),
    value: z.string().trim().min(1, 'Size value is required').max(50),
    unit: z.string().trim().max(20).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateSizeSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    value: z.string().trim().min(1).max(50).optional(),
    unit: z.string().trim().max(20).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const listSizesSchema = z.object({
  query: z.object({
    productId: z.string().optional(),
    active: z.enum(['true', 'false']).optional(),
  }),
});
