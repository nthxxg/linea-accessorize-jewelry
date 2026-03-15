import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createBrandSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Brand name is required').max(100, 'Name must be 100 characters or less'),
    slug: z.string().trim().min(1, 'Slug is required').max(120).regex(slugRegex, 'Slug must be lowercase alphanumeric with hyphens'),
    logoUrl: z.string().url('Invalid logo URL').optional(),
    description: z.string().max(500).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateBrandSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(100, 'Name must be 100 characters or less').optional(),
    slug: z.string().trim().min(1).max(120).regex(slugRegex, 'Slug must be lowercase alphanumeric with hyphens').optional(),
    logoUrl: z.string().url('Invalid logo URL').optional().nullable(),
    description: z.string().max(500).optional(),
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
