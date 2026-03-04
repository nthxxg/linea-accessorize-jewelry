import { z } from 'zod';

export const createBrandSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Brand name is required'),
    slug: z.string().min(1, 'Slug is required'),
    logoUrl: z.string().url('Invalid logo URL').optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateBrandSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    slug: z.string().min(1).optional(),
    logoUrl: z.string().url('Invalid logo URL').optional().nullable(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const listBrandsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
  }),
});
