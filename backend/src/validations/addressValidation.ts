import { z } from 'zod';

export const createAddressSchema = z.object({
  body: z.object({
    recipientName: z.string().min(1, 'Recipient name is required'),
    phone: z.string().min(1, 'Phone is required'),
    province: z.string().min(1, 'Province is required'),
    provinceCode: z.number().int().positive().optional(),
    district: z.string().min(1, 'District is required'),
    districtCode: z.number().int().positive().optional(),
    ward: z.string().min(1, 'Ward is required'),
    wardCode: z.number().int().positive().optional(),
    addressDetail: z.string().min(1, 'Address detail is required'),
    isDefault: z.boolean().optional(),
  }),
});

export const updateAddressSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    recipientName: z.string().min(1).optional(),
    phone: z.string().min(1).optional(),
    province: z.string().min(1).optional(),
    provinceCode: z.number().int().positive().optional(),
    district: z.string().min(1).optional(),
    districtCode: z.number().int().positive().optional(),
    ward: z.string().min(1).optional(),
    wardCode: z.number().int().positive().optional(),
    addressDetail: z.string().min(1).optional(),
    isDefault: z.boolean().optional(),
  }),
});
