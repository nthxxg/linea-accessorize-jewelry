import { env } from '../config/env.js';

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export function passwordResetEmail(token: string): EmailTemplate {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${token}`;

  return {
    subject: 'Đặt Lại Mật Khẩu - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; font-size: 24px;">Đặt Lại Mật Khẩu</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">
          Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản Linea Jewelry. Nhấn vào nút bên dưới để chọn mật khẩu mới:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}"
             style="display: inline-block; padding: 14px 28px; background-color: #333; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: bold;">
            Đặt Lại Mật Khẩu
          </a>
        </div>
        <p style="color: #888; font-size: 14px; line-height: 1.5;">
          Liên kết này sẽ hết hạn sau <strong>15 phút</strong>. Nếu bạn không yêu cầu điều này, bạn có thể bỏ qua email này.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #aaa; font-size: 12px;">
          Nếu nút không hoạt động, hãy sao chép và dán đường dẫn này vào trình duyệt:<br />
          <a href="${resetUrl}" style="color: #aaa;">${resetUrl}</a>
        </p>
      </div>
    `,
    text: `Đặt Lại Mật Khẩu - Linea Jewelry\n\nBạn đã yêu cầu đặt lại mật khẩu. Truy cập liên kết này để chọn mật khẩu mới:\n\n${resetUrl}\n\nLiên kết này sẽ hết hạn sau 15 phút. Nếu bạn không yêu cầu điều này, hãy bỏ qua email này.`,
  };
}

export function emailVerificationEmail(token: string): EmailTemplate {
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`;

  return {
    subject: 'Xác Minh Email - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; font-size: 24px;">Chào Mừng Đến Với Linea Jewelry!</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">
          Cảm ơn bạn đã tạo tài khoản. Vui lòng xác minh địa chỉ email bằng cách nhấn vào nút bên dưới:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyUrl}"
             style="display: inline-block; padding: 14px 28px; background-color: #333; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: bold;">
            Xác Minh Email
          </a>
        </div>
        <p style="color: #888; font-size: 14px; line-height: 1.5;">
          Liên kết này sẽ hết hạn sau <strong>24 giờ</strong>. Nếu bạn không tạo tài khoản, bạn có thể bỏ qua email này.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #aaa; font-size: 12px;">
          Nếu nút không hoạt động, hãy sao chép và dán đường dẫn này vào trình duyệt:<br />
          <a href="${verifyUrl}" style="color: #aaa;">${verifyUrl}</a>
        </p>
      </div>
    `,
    text: `Chào Mừng Đến Với Linea Jewelry!\n\nVui lòng xác minh email bằng cách truy cập liên kết này:\n\n${verifyUrl}\n\nLiên kết này sẽ hết hạn sau 24 giờ. Nếu bạn không tạo tài khoản, hãy bỏ qua email này.`,
  };
}
