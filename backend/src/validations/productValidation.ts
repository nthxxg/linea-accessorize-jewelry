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
    hasVariants: z.boolean().optional(),
    metaTitle: z.string().max(70).optional(),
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
    hasVariants: z.boolean().optional(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
    images: z.array(imageSchema).optional(),
  }),
});

// Multipart schemas — FormData sends everything as strings, so use z.coerce
const booleanFromString = z.preprocess(
  (v) => v === 'true' || v === true,
  z.boolean(),
);

export const createProductMultipartSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  slug: z.string().min(1, 'Slug is required'),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  categoryId: z.string().min(1, 'Category is required'),
  price: z.coerce.number().positive('Price must be positive'),
  discountPrice: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().positive().optional(),
  ),
  costPrice: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().positive().optional(),
  ),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  stockQuantity: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? 0 : v),
    z.coerce.number().int().min(0),
  ),
  minStockLevel: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? 0 : v),
    z.coerce.number().int().min(0),
  ),
  weight: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().positive().optional(),
  ),
  color: z.string().optional(),
  material: z.string().optional(),
  status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']).optional(),
  isFeatured: booleanFromString.optional(),
  hasVariants: booleanFromString.optional(),
  metaTitle: z.string().max(70).optional(),
  metaDescription: z.string().max(160).optional(),
  existingImages: z.string().optional(), // JSON string of ProductImageInput[]
});

export const updateProductMultipartSchema = createProductMultipartSchema.partial().extend({
  existingImages: z.string().optional(),
});

export const bulkStatusSchema = z.object({
  body: z.object({
    productIds: z.array(z.string().min(1)).min(1, 'At least one product ID is required'),
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']),
  }),
});

export const listProductsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
    order: z.string().optional(),
    categoryId: z.string().optional(),
    minPrice: z.string().optional(),
    maxPrice: z.string().optional(),
    status: z.string().optional(),
    isFeatured: z.string().optional(),
    excludeId: z.string().optional(),
    material: z.string().optional(),
    color: z.string().optional(),
  }),
});
