import { z } from 'zod';

export const createVoucherSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Voucher code is required'),
    type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']),
    value: z.number().positive('Value must be positive'),
    minOrderValue: z.number().positive().optional().nullable(),
    maxDiscount: z.number().positive().optional().nullable(),
    usageLimit: z.number().int().positive().optional().nullable(),
    usageLimitPerUser: z.number().int().positive().optional().nullable(),
    validFrom: z.string().datetime('Invalid date format'),
    validTo: z.string().datetime('Invalid date format'),
    isActive: z.boolean().optional(),
    categoryIds: z.array(z.string()).optional(),
    productIds: z.array(z.string()).optional(),
  }),
});

export const updateVoucherSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    code: z.string().min(1).optional(),
    type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']).optional(),
    value: z.number().positive().optional(),
    minOrderValue: z.number().positive().optional().nullable(),
    maxDiscount: z.number().positive().optional().nullable(),
    usageLimit: z.number().int().positive().optional().nullable(),
    usageLimitPerUser: z.number().int().positive().optional().nullable(),
    validFrom: z.string().datetime().optional(),
    validTo: z.string().datetime().optional(),
    isActive: z.boolean().optional(),
    categoryIds: z.array(z.string()).optional(),
    productIds: z.array(z.string()).optional(),
  }),
});

export const validateVoucherSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Voucher code is required'),
    subtotal: z.number().positive('Subtotal must be positive'),
  }),
});
