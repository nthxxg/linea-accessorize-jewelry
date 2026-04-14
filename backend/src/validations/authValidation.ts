import { z } from 'zod';

// signupSchema
export const signupSchema = z.object({
  body: z.object({
    email: z.string().email('Địa chỉ email không hợp lệ'),
    username: z.string().min(3, 'Tên đăng nhập phải có ít nhất 3 ký tự'),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
    firstName: z.string().min(1, 'Vui lòng nhập tên'),
    lastName: z.string().min(1, 'Vui lòng nhập họ'),
    phone: z.string().optional(),
  }),
});

// signinSchema
export const signinSchema = z.object({
  body: z.object({
    username: z.string().min(1, 'Vui lòng nhập tên đăng nhập'),
    password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  }),
});

// forgotPasswordSchema
export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email('Địa chỉ email không hợp lệ'),
  }),
});

// resetPasswordSchema
export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Mã đặt lại là bắt buộc'),
    newPassword: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  }),
});

// verifyEmailSchema
export const verifyEmailSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Mã xác minh là bắt buộc'),
  }),
});

// resendVerificationByEmailSchema
export const resendVerificationByEmailSchema = z.object({
  body: z.object({
    email: z.string().email('Địa chỉ email không hợp lệ'),
  }),
});
