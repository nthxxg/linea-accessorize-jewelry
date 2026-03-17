import { z } from 'zod';

const imageSchema = z.object({
  url: z.string().url('Invalid image URL'),
  publicId: z.string().optional(),
  altText: z.string().optional(),
  isPrimary: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
});

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Product name is required'),
    slug: z.string().min(1, 'Slug is required'),
    description: z.string().optional(),
    shortDescription: z.string().optional(),
    categoryId: z.string().min(1, 'Category is required'),
    brandId: z.string().optional().nullable(),
    price: z.number().positive('Price must be positive'),
    discountPrice: z.number().positive().optional().nullable(),
    costPrice: z.number().positive().optional().nullable(),
    sku: z.string().optional().nullable(),
    barcode: z.string().optional().nullable(),
    stockQuantity: z.number().int().min(0).optional(),
    minStockLevel: z.number().int().min(0).optional(),
    weight: z.number().positive().optional().nullable(),
    color: z.string().optional(),
    material: z.string().optional(),
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']).optional(),
    isFeatured: z.boolean().optional(),
    metaTitle: z.string().max(60).optional(),
    metaDescription: z.string().max(160).optional(),
    images: z.array(imageSchema).optional(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().min(1).optional(),
    slug: z.string().min(1).optional(),
    description: z.string().optional(),
    shortDescription: z.string().optional(),
    categoryId: z.string().min(1).optional(),
    brandId: z.string().optional().nullable(),
    price: z.number().positive().optional(),
    discountPrice: z.number().positive().optional().nullable(),
    costPrice: z.number().positive().optional().nullable(),
    sku: z.string().optional().nullable(),
    barcode: z.string().optional().nullable(),
    stockQuantity: z.number().int().min(0).optional(),
    minStockLevel: z.number().int().min(0).optional(),
    weight: z.number().positive().optional().nullable(),
    color: z.string().optional(),
    material: z.string().optional(),
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']).optional(),
    isFeatured: z.boolean().optional(),
    metaTitle: z.string().max(60).optional(),
    metaDescription: z.string().max(160).optional(),
    images: z.array(imageSchema).optional(),
  }),
});

export const listProductsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
    categoryId: z.string().optional(),
    brandId: z.string().optional(),
    minPrice: z.string().optional(),
    maxPrice: z.string().optional(),
    status: z.string().optional(),
    isFeatured: z.string().optional(),
    excludeId: z.string().optional(),
  }),
});
