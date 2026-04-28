import { z } from 'zod';

const imageSchema = z.object({
  url: z.string().url('Invalid image URL'),
  publicId: z.string().optional(),
  altText: z.string().optional(),
  isPrimary: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
  materialId: z.string().nullable().optional(),
});

// Khi cả price và discountPrice đều có giá trị, discountPrice phải nhỏ hơn price
const discountPriceRefinement = (data: unknown): boolean => {
  const d = data as { price?: number | null; discountPrice?: number | null };
  if (d.price == null || d.discountPrice == null) return true;
  return d.discountPrice < d.price;
};
const discountPriceRefinementOptions: { message: string; path: (string | number)[] } = {
  message: 'Giá khuyến mãi phải nhỏ hơn giá gốc',
  path: ['discountPrice'],
};

const createProductBodySchema = z
  .object({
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
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']).optional(),
    isFeatured: z.boolean().optional(),
    hasVariants: z.boolean().optional(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
    images: z.array(imageSchema).optional(),
  })
  .refine(discountPriceRefinement, discountPriceRefinementOptions);

export const createProductSchema = z.object({
  body: createProductBodySchema,
});

const updateProductBodySchema = z
  .object({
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
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']).optional(),
    isFeatured: z.boolean().optional(),
    hasVariants: z.boolean().optional(),
    metaTitle: z.string().max(70).optional(),
    metaDescription: z.string().max(160).optional(),
    images: z.array(imageSchema).optional(),
  })
  .refine(discountPriceRefinement, discountPriceRefinementOptions);

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: updateProductBodySchema,
});

// Multipart schemas — FormData sends everything as strings, so use z.coerce
const booleanFromString = z.preprocess(
  (v) => v === 'true' || v === true,
  z.boolean(),
);

const createProductMultipartBaseSchema = z.object({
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
  status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE']).optional(),
  isFeatured: booleanFromString.optional(),
  hasVariants: booleanFromString.optional(),
  metaTitle: z.string().max(70).optional(),
  metaDescription: z.string().max(160).optional(),
  existingImages: z.string().optional(), // JSON string of ProductImageInput[]
  materials: z.string().optional(),     // JSON string of MaterialInput[]
  sizes: z.string().optional(),         // JSON string of SizeInput[]
});

export const createProductMultipartSchema = createProductMultipartBaseSchema.refine(
  discountPriceRefinement,
  discountPriceRefinementOptions,
);

export const updateProductMultipartSchema = createProductMultipartBaseSchema
  .partial()
  .extend({
    existingImages: z.string().optional(),
    materials: z.string().optional(),
    sizes: z.string().optional(),
  })
  .refine(discountPriceRefinement, discountPriceRefinementOptions);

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
    onSale: z.string().optional(),
  }),
});
