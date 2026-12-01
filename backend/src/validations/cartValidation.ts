import { z } from 'zod';

export const addToCartSchema = z.object({
  body: z.object({
    productId: z.string().min(1, 'Mã sản phẩm là bắt buộc'),
    quantity: z.number().int().min(1, 'Số lượng phải ít nhất là 1').optional(),
    variantId: z.string().min(1, 'Mã biến thể là bắt buộc').optional().nullable(),
  }),
});

export const updateCartItemSchema = z.object({
  params: z.object({
    productId: z.string().min(1, 'Mã sản phẩm là bắt buộc'),
  }),
  body: z.object({
    quantity: z.number().int().min(1, 'Số lượng phải ít nhất là 1'),
  }),
});
