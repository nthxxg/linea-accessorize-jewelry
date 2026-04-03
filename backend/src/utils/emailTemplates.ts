import { env } from '../config/env.js';

export interface EmailTemplateOutput {
  subject: string;
  html: string;
  text: string;
}

/**
 * Wraps email body content in a consistent branded HTML layout.
 */
function wrapInLayout(bodyHtml: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #333; padding: 20px; text-align: center;">
        <h1 style="color: #d4a853; font-size: 20px; letter-spacing: 3px; margin: 0;">LINEA JEWELRY</h1>
      </div>
      <div style="padding: 30px 20px;">
        ${bodyHtml}
      </div>
      <div style="border-top: 1px solid #eee; padding: 20px; text-align: center;">
        <p style="color: #aaa; font-size: 12px; margin: 0;">
          Linea Jewelry — Trang sức cho phụ nữ hiện đại<br />
          Email: care@linea.vn
        </p>
      </div>
    </div>
  `;
}

/**
 * Replaces {{variable}} placeholders in a template string with values.
 */
export function renderTemplate(template: string, variables: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? `{{${key}}}`);
}

/**
 * Builds an EmailTemplateOutput from a stored template's subject/body and variables.
 */
export function buildEmailFromTemplate(
  subject: string,
  body: string,
  variables: Record<string, string>,
): EmailTemplateOutput {
  const renderedSubject = renderTemplate(subject, variables);
  const renderedBody = renderTemplate(body, variables);
  // Convert plain text body to HTML (preserve line breaks)
  const bodyHtml = renderedBody
    .split('\n')
    .map((line) => (line.trim() === '' ? '<br />' : `<p style="color: #555; font-size: 16px; line-height: 1.5; margin: 0 0 10px;">${line}</p>`))
    .join('\n');

  return {
    subject: renderedSubject,
    html: wrapInLayout(bodyHtml),
    text: renderedBody,
  };
}

// ─── Default email template content (used as seed data) ─────────────────────

export const DEFAULT_TEMPLATES = [
  {
    name: 'Order Confirmation',
    slug: 'order-confirmation',
    triggerEvent: 'order_confirmation',
    subject: 'Your Linea order #{{orderNumber}} has been confirmed',
    body: `Dear {{customerName}},

Thank you for your order! We're delighted to confirm that your purchase has been successfully placed.

Order Details:
  Order Number: {{orderNumber}}
  Order Total: {{orderTotal}}

We'll begin preparing your items right away and will notify you once your order has shipped.

If you have any questions, please don't hesitate to contact us at {{supportEmail}}.

With warmth,
{{storeName}} Team`,
    isActive: true,
  },
  {
    name: 'Shipping Notification',
    slug: 'shipping-notification',
    triggerEvent: 'shipping_notification',
    subject: 'Your Linea order {{orderNumber}} is on its way',
    body: `Hi {{customerName}},

Great news! Your order {{orderNumber}} has been shipped and is now on its way to you.

Tracking Information:
  Tracking Number: {{trackingNumber}}

You can use your tracking number to monitor your shipment's progress.

Thank you for choosing {{storeName}}.

Warmly,
{{storeName}} Team`,
    isActive: true,
  },
  {
    name: 'Delivery Confirmed',
    slug: 'delivery-confirmed',
    triggerEvent: 'delivery_confirmed',
    subject: 'Your Linea order {{orderNumber}} has been delivered',
    body: `Dear {{customerName}},

Your order {{orderNumber}} has been successfully delivered! We hope you love your new jewelry.

If you have any concerns about your order, please contact us within 7 days at {{supportEmail}}.

We'd love to hear your thoughts — please consider leaving a review to help other customers.

Thank you for being a valued customer of {{storeName}}.

With love,
{{storeName}} Team`,
    isActive: true,
  },
  {
    name: 'Order Cancelled',
    slug: 'order-cancelled',
    triggerEvent: 'order_cancelled',
    subject: 'Your Linea order {{orderNumber}} has been cancelled',
    body: `Dear {{customerName}},

We're sorry to inform you that your order {{orderNumber}} has been cancelled.

If a payment was made, a full refund of {{orderTotal}} will be processed within 3–5 business days.

If you did not request this cancellation or have any questions, please contact us immediately at {{supportEmail}}.

We apologize for any inconvenience and hope to serve you again soon.

Sincerely,
{{storeName}} Team`,
    isActive: true,
  },
  {
    name: 'Password Reset',
    slug: 'password-reset',
    triggerEvent: 'password_reset',
    subject: 'Reset your Linea account password',
    body: `Hello {{customerName}},

We received a request to reset the password for your {{storeName}} account.

Click the link below to reset your password. This link will expire in 15 minutes.

{{resetUrl}}

If you did not request a password reset, please ignore this email.

Best regards,
{{storeName}} Security Team`,
    isActive: true,
  },
  {
    name: 'Welcome Email',
    slug: 'welcome',
    triggerEvent: 'welcome',
    subject: 'Welcome to Linea Jewelry',
    body: `Dear {{customerName}},

Welcome to {{storeName}}! We're thrilled to have you as part of our community.

As a new member, you'll enjoy:
  - Exclusive access to new collections
  - Early sale notifications
  - Personalized recommendations
  - Dedicated customer care at {{supportEmail}}

Start exploring our curated collection of premium women's jewelry.

Thank you for choosing {{storeName}}.

With joy,
{{storeName}} Team`,
    isActive: true,
  },
] as const;

export function passwordResetEmail(token: string): EmailTemplateOutput {
  const resetUrl = `${env.FRONTEND_URL}/dat-lai-mat-khau?token=${token}`;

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

export function emailVerificationEmail(token: string): EmailTemplateOutput {
  const verifyUrl = `${env.FRONTEND_URL}/xac-thuc-email?token=${token}`;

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
