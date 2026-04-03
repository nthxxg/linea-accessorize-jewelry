import { z } from 'zod';

export const createMaterialSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Product is required'),
    value: z.string().trim().min(1, 'Material value is required').max(100),
    label: z.string().trim().min(1, 'Material label is required').max(100),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color').optional().nullable(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateMaterialSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    value: z.string().trim().min(1).max(100).optional(),
    label: z.string().trim().min(1).max(100).optional(),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid hex color').optional().nullable(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const listMaterialsSchema = z.object({
  query: z.object({
    productId: z.string().optional(),
    active: z.enum(['true', 'false']).optional(),
  }),
});
