import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    phone: z.string().optional().nullable(),
    avatarUrl: z.string().url('URL avatar không hợp lệ').optional().nullable(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Yêu cầu nhập mật khẩu hiện tại'),
    newPassword: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự'),
  }),
});

export const adminCreateUserSchema = z.object({
  body: z.object({
    email: z.string().email('Email không hợp lệ'),
    username: z.string()
      .min(3, 'Tên người dùng phải có ít nhất 3 ký tự')
      .max(30, 'Tên người dùng phải có nhiều nhất 30 ký tự')
      .regex(/^[a-zA-Z0-9._-]+$/, 'Tên người dùng chỉ được chứa chữ cái (a-z), số, dấu chấm, gạch dưới hoặc gạch ngang'),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
    firstName: z.string().min(1, 'Tên là bắt buộc'),
    lastName: z.string().min(1, 'Họ là bắt buộc'),
    phone: z.string().optional(),
    role: z.enum(['CUSTOMER', 'STAFF', 'ADMIN']).optional(),
  }),
});

export const adminUpdateUserSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    phone: z.string().optional().nullable(),
    avatarUrl: z.string().url().optional().nullable(),
    role: z.enum(['CUSTOMER', 'STAFF', 'ADMIN']).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const listUsersSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    sort: z.string().optional(),
    role: z.string().optional(),
    isActive: z.string().optional(),
  }),
});
