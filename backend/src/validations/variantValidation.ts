import { z } from 'zod';

const variantAttributeSchema = z.object({
  name: z.string().min(1, 'Tên thuộc tính là bắt buộc'),
  value: z.string().min(1, 'Giá trị thuộc tính là bắt buộc'),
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
    variantIds: z.array(z.string().min(1)).min(1, 'Ít nhất một ID biến thể là bắt buộc'),
  }),
});

export const generateVariantsSchema = z.object({
  body: z.object({
    axes: z.record(z.string(), z.array(z.string().min(1)).min(1)),
    basePrice: z.number().positive().optional(),
    baseSku: z.string().optional(),
  }),
});
