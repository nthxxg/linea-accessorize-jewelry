import { z } from 'zod';

export const createVoucherSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Mã voucher là bắt buộc'),
    type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']),
    value: z.number().nonnegative('Giá trị phải là số không âm'),
    minOrderValue: z.number().positive().optional().nullable(),
    maxDiscount: z.number().positive().optional().nullable(),
    usageLimit: z.number().int().positive().optional().nullable(),
    usageLimitPerUser: z.number().int().positive().optional().nullable(),
    validFrom: z.string().datetime('Ngày không hợp lệ'),
    validTo: z.string().datetime('Ngày không hợp lệ'),
    isActive: z.boolean().optional(),
    isPublic: z.boolean().optional(),
    categoryIds: z.array(z.string()).optional(),
    productIds: z.array(z.string()).optional(),
  }).superRefine((data, ctx) => {
    if (data.type !== 'FREE_SHIPPING' && data.value <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Giá trị phải là số dương đối với các tham số PERCENTAGE và FIXED_AMOUNT',
        path: ['value'],
      });
    }
    if (new Date(data.validFrom).getTime() >= new Date(data.validTo).getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ngày kết thúc phải sau ngày bắt đầu',
        path: ['validTo'],
      });
    }
  }),
});

export const updateVoucherSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    code: z.string().min(1).optional(),
    type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']).optional(),
    value: z.number().nonnegative().optional(),
    minOrderValue: z.number().positive().optional().nullable(),
    maxDiscount: z.number().positive().optional().nullable(),
    usageLimit: z.number().int().positive().optional().nullable(),
    usageLimitPerUser: z.number().int().positive().optional().nullable(),
    validFrom: z.string().datetime().optional(),
    validTo: z.string().datetime().optional(),
    isActive: z.boolean().optional(),
    isPublic: z.boolean().optional(),
    categoryIds: z.array(z.string()).optional(),
    productIds: z.array(z.string()).optional(),
  }).superRefine((data, ctx) => {
    if (data.type && data.type !== 'FREE_SHIPPING' && data.value !== undefined && data.value <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Giá trị phải là số dương đối với các tham số PERCENTAGE và FIXED_AMOUNT',
        path: ['value'],
      });
    }
    if (data.validFrom && data.validTo
        && new Date(data.validFrom).getTime() >= new Date(data.validTo).getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ngày kết thúc phải sau ngày bắt đầu',
        path: ['validTo'],
      });
    }
  }),
});

export const validateVoucherSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'Mã voucher là bắt buộc'),
    subtotal: z.number().positive('Tổng cộng phải là số dương'),
  }),
});
