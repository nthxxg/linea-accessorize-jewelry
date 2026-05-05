import { z } from 'zod';

const orderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1),
  variantId: z.string().optional(),
});

export const createOrderSchema = z.object({
  body: z.object({
    items: z.array(orderItemSchema).min(1, 'At least one item is required'),
    paymentMethod: z.enum(['COD', 'VNPAY', 'BANK_TRANSFER']),
    recipientName: z.string().min(1, 'Recipient name is required'),
    recipientPhone: z.string().min(1, 'Recipient phone is required'),
    shippingProvince: z.string().min(1, 'Province is required'),
    shippingDistrict: z.string().min(1, 'District is required'),
    shippingWard: z.string().min(1, 'Ward is required'),
    shippingAddress: z.string().min(1, 'Address is required'),
    notes: z.string().optional(),
    voucherCode: z.string().optional(),
    shippingFee: z.number().min(0).optional(),
    guestEmail: z.string().email('Email không hợp lệ').optional(),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    status: z.enum(['CONFIRMED', 'PACKAGING', 'SHIPPING', 'DELIVERED']),
    note: z.string().optional(),
    trackingNumber: z.string().optional(),
  }),
});

export const cancelMyOrderSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    reason: z
      .string({ required_error: 'Vui lòng cung cấp lý do hủy đơn' })
      .min(1, 'Vui lòng cung cấp lý do hủy đơn')
      .max(300, 'Lý do hủy đơn không được vượt quá 300 ký tự'),
  }),
});

export const adminCancelOrderSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    reason: z.string().max(300).optional(),
  }),
});
