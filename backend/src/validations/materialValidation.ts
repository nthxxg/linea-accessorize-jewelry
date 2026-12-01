import { z } from 'zod';

export const createMaterialSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Mã sản phẩm là bắt buộc'),
    value: z.string().trim().min(1, 'Giá trị vật liệu là bắt buộc').max(100),
    label: z.string().trim().min(1, 'Nhãn vật liệu là bắt buộc').max(100),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Mã màu hex không hợp lệ').optional().nullable(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateMaterialSchema = z.object({
  params: z.object({ id: z.string().min(1, 'Mã vật liệu là bắt buộc') }),
  body: z.object({
    value: z.string().trim().min(1, 'Giá trị vật liệu là bắt buộc').max(100).optional(),
    label: z.string().trim().min(1, 'Nhãn vật liệu là bắt buộc').max(100).optional(),
    colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Mã màu hex không hợp lệ').optional().nullable(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const listMaterialsSchema = z.object({
  query: z.object({
    productId: z.string().optional(),
    active: z.enum(['true', 'false']).optional(),
  }),
});
