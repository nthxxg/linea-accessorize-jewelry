import { z } from 'zod';

const variantAttributeSchema = z.object({
  name: z.string().min(1, 'Attribute name is required'),
  value: z.string().min(1, 'Attribute value is required'),
});

export const createVariantSchema = z.object({
  body: z.object({
    sku: z.string().min(1, 'SKU is required'),
    barcode: z.string().optional().nullable(),
    price: z.number().positive('Price must be positive'),
    discountPrice: z.number().positive().optional().nullable(),
    costPrice: z.number().positive().optional().nullable(),
    stockQuantity: z.number().int().min(0).optional(),
    weight: z.number().positive().optional().nullable(),
    isActive: z.boolean().optional(),
    attributes: z.array(variantAttributeSchema).min(1, 'At least one attribute is required'),
  }),
});

export const updateVariantSchema = z.object({
  body: z.object({
    sku: z.string().min(1).optional(),
    barcode: z.string().optional().nullable(),
    price: z.number().positive().optional(),
    discountPrice: z.number().positive().optional().nullable(),
    costPrice: z.number().positive().optional().nullable(),
    stockQuantity: z.number().int().min(0).optional(),
    weight: z.number().positive().optional().nullable(),
    isActive: z.boolean().optional(),
    attributes: z.array(variantAttributeSchema).optional(),
  }),
});

export const bulkDeleteSchema = z.object({
  body: z.object({
    variantIds: z.array(z.string().min(1)).min(1, 'At least one variant ID is required'),
  }),
});

export const generateVariantsSchema = z.object({
  body: z.object({
    axes: z.record(z.string(), z.array(z.string().min(1)).min(1)),
    basePrice: z.number().positive().optional(),
    baseSku: z.string().optional(),
  }),
});
