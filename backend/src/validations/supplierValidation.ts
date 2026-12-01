import { z } from 'zod';

export const createSupplierSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Tên nhà cung cấp là bắt buộc').max(150, 'Tên phải từ 1-150 ký tự'),
    contactPerson: z.string().trim().min(1, 'Người liên hệ là bắt buộc').max(100),
    phone: z.string().trim().min(1, 'Số điện thoại là bắt buộc').max(20),
    email: z.string().trim().min(1, 'Email là bắt buộc').email('Email không hợp lệ').max(100),
    address: z.string().trim().min(1, 'Địa chỉ là bắt buộc').max(300),
    taxCode: z.string().trim().max(30).optional(),
    paymentTerms: z.string().trim().max(100).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateSupplierSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(150, 'Tên phải từ 1-150 ký tự').optional(),
    contactPerson: z.string().trim().min(1, 'Người liên hệ không thể để trống').max(100).optional(),
    phone: z.string().trim().min(1, 'Số điện thoại không thể để trống').max(20).optional(),
    email: z.string().trim().min(1, 'Email không thể để trống').email('Email không hợp lệ').max(100).optional(),
    address: z.string().trim().min(1, 'Địa chỉ không thể để trống').max(300).optional(),
    taxCode: z.string().trim().max(30).optional().nullable(),
    paymentTerms: z.string().trim().max(100).optional().nullable(),
    isActive: z.boolean().optional(),
  }),
});

export const listSuppliersSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
  }),
});
