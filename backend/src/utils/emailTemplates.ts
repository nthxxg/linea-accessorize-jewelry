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
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff;">
      <div style="background-color: #333; padding: 20px; text-align: center;">
        <h1 style="color: #d4a853; font-size: 20px; letter-spacing: 3px; margin: 0;">LINEA JEWELRY</h1>
      </div>
      <div style="padding: 30px 20px;">
        ${bodyHtml}
      </div>
      <div style="border-top: 1px solid #eee; padding: 20px; text-align: center;">
        <p style="color: #aaa; font-size: 12px; margin: 0;">
          Linea Jewelry — Trang s\u1ee9c cho ph\u1ee5 n\u1eef hi\u1ec7n \u0111\u1ea1i<br />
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
 *
 * Two-pass rendering:
 * 1. Render all variables EXCEPT `orderItemsHtml` (which is raw HTML)
 * 2. Convert plain text body lines to <p> tags
 * 3. Replace `{{orderItemsHtml}}` placeholder with raw HTML (no <p> wrapping)
 */
export function buildEmailFromTemplate(
  subject: string,
  body: string,
  variables: Record<string, string>,
): EmailTemplateOutput {
  // Separate orderItemsHtml from other variables
  const { orderItemsHtml, ...textVariables } = variables;

  const renderedSubject = renderTemplate(subject, variables);

  // First pass: render text variables only
  const bodyWithTextVars = renderTemplate(body, textVariables);

  // Convert plain text body to HTML (preserve line breaks), skip the orderItemsHtml placeholder
  const bodyHtml = bodyWithTextVars
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed === '') return '<br />';
      // Preserve the {{orderItemsHtml}} placeholder as-is (will be replaced in next pass)
      if (trimmed === '{{orderItemsHtml}}') return '{{orderItemsHtml}}';
      return `<p style="color: #555; font-size: 16px; line-height: 1.5; margin: 0 0 10px;">${trimmed}</p>`;
    })
    .join('\n');

  // Second pass: inject raw HTML for orderItemsHtml
  const finalHtml = orderItemsHtml
    ? bodyHtml.replace('{{orderItemsHtml}}', orderItemsHtml)
    : bodyHtml;

  // Plain text: render all variables including orderItemsText (if provided)
  const renderedBody = renderTemplate(body, {
    ...variables,
    orderItemsHtml: variables.orderItemsText || variables.orderItemsHtml || '',
  });

  return {
    subject: renderedSubject,
    html: wrapInLayout(finalHtml),
    text: renderedBody,
  };
}

// ─── Default email template content (used as seed data) ─────────────────────

export const DEFAULT_TEMPLATES = [
  {
    name: 'X\u00e1c Nh\u1eadn \u0110\u01a1n H\u00e0ng',
    slug: 'order-confirmation',
    triggerEvent: 'order_confirmation',
    subject: 'Linea Jewelry — X\u00e1c nh\u1eadn \u0111\u01a1n h\u00e0ng #{{orderNumber}}',
    body: `Xin ch\u00e0o {{customerName}},

C\u1ea3m \u01a1n b\u1ea1n \u0111\u00e3 \u0111\u1eb7t h\u00e0ng t\u1ea1i {{storeName}}! \u0110\u01a1n h\u00e0ng c\u1ee7a b\u1ea1n \u0111\u00e3 \u0111\u01b0\u1ee3c ti\u1ebfp nh\u1eadn.

M\u00c3 \u0110\u01a0N H\u00c0NG: {{orderNumber}}
NG\u00c0Y \u0110\u1eb6T: {{orderDate}}

CHI TI\u1ebeT \u0110\u01a0N H\u00c0NG:
{{orderItemsHtml}}

T\u1ea1m t\u00ednh: {{subtotal}}
Ph\u00ed v\u1eadn chuy\u1ec3n: {{shippingFee}}
Gi\u1ea3m gi\u00e1: {{discountAmount}}
T\u1ed4NG C\u1ed8NG: {{orderTotal}}

\u0110\u1ecaA CH\u1ec8 GIAO H\u00c0NG:
{{customerName}} — {{recipientPhone}}
{{shippingAddress}}

PH\u01af\u01a0NG TH\u1ee8C THANH TO\u00c1N: {{paymentMethod}}
{{paymentNote}}

N\u1ebfu b\u1ea1n c\u00f3 b\u1ea5t k\u1ef3 th\u1eafc m\u1eafc n\u00e0o, vui l\u00f2ng li\u00ean h\u1ec7 {{supportEmail}}.

Th\u00e2n m\u1ebfn,
\u0110\u1ed9i ng\u0169 {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Th\u00f4ng B\u00e1o Giao H\u00e0ng',
    slug: 'shipping-notification',
    triggerEvent: 'shipping_notification',
    subject: 'Linea Jewelry — \u0110\u01a1n h\u00e0ng {{orderNumber}} \u0111ang \u0111\u01b0\u1ee3c giao',
    body: `Xin ch\u00e0o {{customerName}},

\u0110\u01a1n h\u00e0ng {{orderNumber}} c\u1ee7a b\u1ea1n \u0111\u00e3 \u0111\u01b0\u1ee3c chuy\u1ec3n cho \u0111\u01a1n v\u1ecb v\u1eadn chuy\u1ec3n.

M\u00e3 v\u1eadn \u0111\u01a1n: {{trackingNumber}}

B\u1ea1n c\u00f3 th\u1ec3 theo d\u00f5i tr\u1ea1ng th\u00e1i giao h\u00e0ng b\u1eb1ng m\u00e3 v\u1eadn \u0111\u01a1n tr\u00ean.

C\u1ea3m \u01a1n b\u1ea1n \u0111\u00e3 tin t\u01b0\u1edfng {{storeName}}.

Th\u00e2n m\u1ebfn,
\u0110\u1ed9i ng\u0169 {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Giao Hàng Thành Công',
    slug: 'delivery-confirmed',
    triggerEvent: 'delivery_confirmed',
    subject: 'Linea Jewelry — Đơn hàng {{orderNumber}} đã giao thành công',
    body: `Xin chào {{customerName}},

Đơn hàng {{orderNumber}} của bạn đã được giao thành công vào ngày {{deliveryDate}}. Hy vọng bạn hài lòng với sản phẩm từ {{storeName}}!

{{orderItemsHtml}}

── CHÍNH SÁCH ĐỔI TRẢ (7 NGÀY) ──

Bạn có 7 ngày kể từ ngày nhận hàng ({{deliveryDate}}) để yêu cầu đổi trả sản phẩm. Điều kiện áp dụng:
• Sản phẩm còn nguyên tem, nhãn mác và bao bì
• Sản phẩm chưa qua sử dụng, không bị trầy xước hay hư hỏng
• Kèm theo hoá đơn hoặc mã đơn hàng {{orderNumber}}

Để gửi yêu cầu đổi trả, vui lòng truy cập mục "Đơn hàng" trong tài khoản của bạn và nhấn "Yêu cầu đổi trả".

── BẢO HÀNH SẢN PHẨM (3 THÁNG) ──

Tất cả sản phẩm trang sức từ {{storeName}} được bảo hành 3 tháng cho các lỗi sản xuất, bao gồm:
• Đứt dây chuyền, lỏng mắt khóa do lỗi gia công
• Bong tróc lớp mạ trong điều kiện sử dụng bình thường
• Hư hỏng đá đính do lỗi kỹ thuật

Lưu ý: Bảo hành không áp dụng cho hư hỏng do va đập, tiếp xúc hoá chất, hoặc sử dụng không đúng cách.

Nếu cần hỗ trợ, vui lòng liên hệ {{supportEmail}}.

Chúng tôi rất mong nhận được đánh giá từ bạn!

Cảm ơn bạn đã tin tưởng {{storeName}}.

Trân trọng,
Đội ngũ {{storeName}}`,
    isActive: true,
  },
  {
    name: 'H\u1ee7y \u0110\u01a1n H\u00e0ng',
    slug: 'order-cancelled',
    triggerEvent: 'order_cancelled',
    subject: 'Linea Jewelry — \u0110\u01a1n h\u00e0ng {{orderNumber}} \u0111\u00e3 b\u1ecb h\u1ee7y',
    body: `Xin ch\u00e0o {{customerName}},

Ch\u00fang t\u00f4i xin th\u00f4ng b\u00e1o r\u1eb1ng \u0111\u01a1n h\u00e0ng {{orderNumber}} c\u1ee7a b\u1ea1n \u0111\u00e3 b\u1ecb h\u1ee7y.

CHI TI\u1ebeT \u0110\u01a1N H\u00c0NG \u0110\u00c3 H\u1ee6Y:
{{orderItemsHtml}}

T\u1ed4NG GI\u00c1 TR\u1eca: {{orderTotal}}

PH\u01af\u01a0NG TH\u1ee8C THANH TO\u00c1N: {{paymentMethod}}
{{paymentNote}}

N\u1ebfu b\u1ea1n kh\u00f4ng y\u00eau c\u1ea7u h\u1ee7y \u0111\u01a1n ho\u1eb7c c\u00f3 b\u1ea5t k\u1ef3 th\u1eafc m\u1eafc n\u00e0o, vui l\u00f2ng li\u00ean h\u1ec7 ngay {{supportEmail}}.

Ch\u00fang t\u00f4i xin l\u1ed7i v\u00ec s\u1ef1 b\u1ea5t ti\u1ec7n v\u00e0 hy v\u1ecdng \u0111\u01b0\u1ee3c ph\u1ee5c v\u1ee5 b\u1ea1n trong t\u01b0\u01a1ng lai.

Tr\u00e2n tr\u1ecdng,
\u0110\u1ed9i ng\u0169 {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Thanh To\u00e1n VNPay Th\u00e0nh C\u00f4ng',
    slug: 'vnpay-payment-success',
    triggerEvent: 'vnpay_payment_success',
    subject: 'Linea Jewelry — Thanh to\u00e1n th\u00e0nh c\u00f4ng cho \u0111\u01a1n h\u00e0ng #{{orderNumber}}',
    body: `Xin ch\u00e0o {{customerName}},

B\u1ea1n \u0111\u00e3 thanh to\u00e1n th\u00e0nh c\u00f4ng cho \u0111\u01a1n h\u00e0ng {{orderNumber}} qua VNPay.

S\u1ed0 TI\u1ec0N \u0110\u00c3 THANH TO\u00c1N: {{orderTotal}}

\u0110\u01a1n h\u00e0ng c\u1ee7a b\u1ea1n \u0111\u00e3 \u0111\u01b0\u1ee3c x\u00e1c nh\u1eadn v\u00e0 ch\u00fang t\u00f4i s\u1ebd b\u1eaft \u0111\u1ea7u chu\u1ea9n b\u1ecb h\u00e0ng ngay.

CHI TI\u1ebeT \u0110\u01a0N H\u00c0NG:
{{orderItemsHtml}}

\u0110\u1ecaA CH\u1ec8 GIAO H\u00c0NG:
{{customerName}} — {{recipientPhone}}
{{shippingAddress}}

N\u1ebfu b\u1ea1n c\u00f3 b\u1ea5t k\u1ef3 th\u1eafc m\u1eafc n\u00e0o, vui l\u00f2ng li\u00ean h\u1ec7 {{supportEmail}}.

Th\u00e2n m\u1ebfn,
\u0110\u1ed9i ng\u0169 {{storeName}}`,
    isActive: true,
  },
  {
    name: '\u0110\u1eb7t L\u1ea1i M\u1eadt Kh\u1ea9u',
    slug: 'password-reset',
    triggerEvent: 'password_reset',
    subject: '\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u t\u00e0i kho\u1ea3n Linea Jewelry',
    body: `Xin ch\u00e0o {{customerName}},

Ch\u00fang t\u00f4i nh\u1eadn \u0111\u01b0\u1ee3c y\u00eau c\u1ea7u \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u cho t\u00e0i kho\u1ea3n {{storeName}} c\u1ee7a b\u1ea1n.

Nh\u1ea5p v\u00e0o li\u00ean k\u1ebft b\u00ean d\u01b0\u1edbi \u0111\u1ec3 \u0111\u1eb7t m\u1eadt kh\u1ea9u m\u1edbi. Li\u00ean k\u1ebft n\u00e0y s\u1ebd h\u1ebft h\u1ea1n sau 15 ph\u00fat.

{{resetUrl}}

N\u1ebfu b\u1ea1n kh\u00f4ng y\u00eau c\u1ea7u \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u, vui l\u00f2ng b\u1ecf qua email n\u00e0y.

Tr\u00e2n tr\u1ecdng,
\u0110\u1ed9i ng\u0169 B\u1ea3o m\u1eadt {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Ch\u00e0o M\u1eebng',
    slug: 'welcome',
    triggerEvent: 'welcome',
    subject: 'Ch\u00e0o m\u1eebng b\u1ea1n \u0111\u1ebfn v\u1edbi Linea Jewelry!',
    body: `Xin ch\u00e0o {{customerName}},

Ch\u00e0o m\u1eebng b\u1ea1n \u0111\u1ebfn v\u1edbi {{storeName}}! Ch\u00fang t\u00f4i r\u1ea5t vui khi c\u00f3 b\u1ea1n trong c\u1ed9ng \u0111\u1ed3ng c\u1ee7a ch\u00fang t\u00f4i.

V\u1edbi t\u01b0 c\u00e1ch th\u00e0nh vi\u00ean m\u1edbi, b\u1ea1n s\u1ebd \u0111\u01b0\u1ee3c:
  - Truy c\u1eadp s\u1edbm c\u00e1c b\u1ed9 s\u01b0u t\u1eadp m\u1edbi
  - Th\u00f4ng b\u00e1o khuy\u1ebfn m\u00e3i s\u1edbm
  - G\u1ee3i \u00fd s\u1ea3n ph\u1ea9m c\u00e1 nh\u00e2n h\u00f3a
  - H\u1ed7 tr\u1ee3 kh\u00e1ch h\u00e0ng t\u1eadn t\u00e2m qua {{supportEmail}}

H\u00e3y kh\u00e1m ph\u00e1 b\u1ed9 s\u01b0u t\u1eadp trang s\u1ee9c cao c\u1ea5p d\u00e0nh cho ph\u1ee5 n\u1eef c\u1ee7a ch\u00fang t\u00f4i.

C\u1ea3m \u01a1n b\u1ea1n \u0111\u00e3 ch\u1ecdn {{storeName}}.

Th\u00e2n m\u1ebfn,
\u0110\u1ed9i ng\u0169 {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Phê Duyệt Đổi Trả',
    slug: 'return-approved',
    triggerEvent: 'return_approved',
    subject: 'Linea Jewelry — Yêu cầu đổi trả đơn hàng {{orderNumber}} đã được chấp nhận',
    body: `Xin chào {{customerName}},

Yêu cầu đổi trả cho đơn hàng {{orderNumber}} của bạn đã được chấp nhận.

Số tiền hoàn dự kiến: {{refundAmount}}

── HƯỚNG DẪN GỬI HÀNG TRẢ ──

Vui lòng gửi sản phẩm trả về địa chỉ cửa hàng qua bưu điện hoặc dịch vụ chuyển phát:

Người nhận: Linea Jewelry — Bộ phận Đổi Trả
Địa chỉ: 123 Đồng Khởi, Quận 1, TP. Hồ Chí Minh
Điện thoại: 0901 234 567

Lưu ý khi đóng gói:
• Giữ nguyên tem, nhãn mác và bao bì sản phẩm
• Ghi rõ mã đơn hàng {{orderNumber}} bên ngoài bưu kiện
• Đóng gói cẩn thận để tránh hư hỏng trong quá trình vận chuyển

Sau khi chúng tôi nhận và kiểm tra sản phẩm, hoàn tiền sẽ được xử lý trong 3–5 ngày làm việc.

Nếu cần hỗ trợ, vui lòng liên hệ {{supportEmail}}.

Trân trọng,
Đội ngũ {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Từ Chối Đổi Trả',
    slug: 'return-rejected',
    triggerEvent: 'return_rejected',
    subject: 'Linea Jewelry — Yêu cầu đổi trả đơn hàng {{orderNumber}} không được chấp nhận',
    body: `Xin chào {{customerName}},

Sau khi xem xét, chúng tôi rất tiếc phải thông báo rằng yêu cầu đổi trả cho đơn hàng {{orderNumber}} của bạn không được chấp nhận.

Lý do: {{adminNotes}}

Nếu bạn có thắc mắc hoặc muốn cung cấp thêm thông tin, vui lòng liên hệ {{supportEmail}} để được hỗ trợ.

Chúng tôi xin lỗi vì sự bất tiện và mong được tiếp tục phục vụ bạn.

Trân trọng,
Đội ngũ {{storeName}}`,
    isActive: true,
  },
  {
    name: 'Hoàn Tiền Thành Công',
    slug: 'return-refund-completed',
    triggerEvent: 'return_refund_completed',
    subject: 'Linea Jewelry — Hoàn tiền thành công cho đơn hàng {{orderNumber}}',
    body: `Xin chào {{customerName}},

Chúng tôi đã hoàn tiền thành công cho yêu cầu đổi trả đơn hàng {{orderNumber}} của bạn.

── CHI TIẾT HOÀN TIỀN ──

Số tiền hoàn: {{refundAmount}}
Phương thức hoàn tiền: {{refundMethod}}

Thời gian nhận tiền dự kiến:
• Chuyển khoản ngân hàng: 1–3 ngày làm việc
• Hoàn về phương thức thanh toán gốc (VNPay): 3–5 ngày làm việc
• Tín dụng cửa hàng: Có hiệu lực ngay lập tức

Nếu sau thời gian trên bạn chưa nhận được tiền hoàn, vui lòng liên hệ {{supportEmail}}.

Cảm ơn bạn đã tin tưởng {{storeName}}.

Trân trọng,
Đội ngũ {{storeName}}`,
    isActive: true,
  },
] as const;

export function passwordResetEmail(token: string): EmailTemplateOutput {
  const resetUrl = `${env.FRONTEND_URL}/dat-lai-mat-khau?token=${token}`;

  return {
    subject: '\u0110\u1eb7t L\u1ea1i M\u1eadt Kh\u1ea9u - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; font-size: 24px;">\u0110\u1eb7t L\u1ea1i M\u1eadt Kh\u1ea9u</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">
          B\u1ea1n \u0111\u00e3 y\u00eau c\u1ea7u \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u cho t\u00e0i kho\u1ea3n Linea Jewelry. Nh\u1ea5n v\u00e0o n\u00fat b\u00ean d\u01b0\u1edbi \u0111\u1ec3 ch\u1ecdn m\u1eadt kh\u1ea9u m\u1edbi:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}"
             style="display: inline-block; padding: 14px 28px; background-color: #333; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: bold;">
            \u0110\u1eb7t L\u1ea1i M\u1eadt Kh\u1ea9u
          </a>
        </div>
        <p style="color: #888; font-size: 14px; line-height: 1.5;">
          Li\u00ean k\u1ebft n\u00e0y s\u1ebd h\u1ebft h\u1ea1n sau <strong>15 ph\u00fat</strong>. N\u1ebfu b\u1ea1n kh\u00f4ng y\u00eau c\u1ea7u \u0111i\u1ec1u n\u00e0y, b\u1ea1n c\u00f3 th\u1ec3 b\u1ecf qua email n\u00e0y.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #aaa; font-size: 12px;">
          N\u1ebfu n\u00fat kh\u00f4ng ho\u1ea1t \u0111\u1ed9ng, h\u00e3y sao ch\u00e9p v\u00e0 d\u00e1n \u0111\u01b0\u1eddng d\u1eabn n\u00e0y v\u00e0o tr\u00ecnh duy\u1ec7t:<br />
          <a href="${resetUrl}" style="color: #aaa;">${resetUrl}</a>
        </p>
      </div>
    `,
    text: `\u0110\u1eb7t L\u1ea1i M\u1eadt Kh\u1ea9u - Linea Jewelry\n\nB\u1ea1n \u0111\u00e3 y\u00eau c\u1ea7u \u0111\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u. Truy c\u1eadp li\u00ean k\u1ebft n\u00e0y \u0111\u1ec3 ch\u1ecdn m\u1eadt kh\u1ea9u m\u1edbi:\n\n${resetUrl}\n\nLi\u00ean k\u1ebft n\u00e0y s\u1ebd h\u1ebft h\u1ea1n sau 15 ph\u00fat. N\u1ebfu b\u1ea1n kh\u00f4ng y\u00eau c\u1ea7u \u0111i\u1ec1u n\u00e0y, h\u00e3y b\u1ecf qua email n\u00e0y.`,
  };
}

export function emailVerificationEmail(token: string): EmailTemplateOutput {
  const verifyUrl = `${env.FRONTEND_URL}/xac-thuc-email?token=${token}`;

  return {
    subject: 'X\u00e1c Minh Email - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; font-size: 24px;">Ch\u00e0o M\u1eebng \u0110\u1ebfn V\u1edbi Linea Jewelry!</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">
          C\u1ea3m \u01a1n b\u1ea1n \u0111\u00e3 t\u1ea1o t\u00e0i kho\u1ea3n. Vui l\u00f2ng x\u00e1c minh \u0111\u1ecba ch\u1ec9 email b\u1eb1ng c\u00e1ch nh\u1ea5n v\u00e0o n\u00fat b\u00ean d\u01b0\u1edbi:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyUrl}"
             style="display: inline-block; padding: 14px 28px; background-color: #333; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: bold;">
            X\u00e1c Minh Email
          </a>
        </div>
        <p style="color: #888; font-size: 14px; line-height: 1.5;">
          Li\u00ean k\u1ebft n\u00e0y s\u1ebd h\u1ebft h\u1ea1n sau <strong>24 gi\u1edd</strong>. N\u1ebfu b\u1ea1n kh\u00f4ng t\u1ea1o t\u00e0i kho\u1ea3n, b\u1ea1n c\u00f3 th\u1ec3 b\u1ecf qua email n\u00e0y.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #aaa; font-size: 12px;">
          N\u1ebfu n\u00fat kh\u00f4ng ho\u1ea1t \u0111\u1ed9ng, h\u00e3y sao ch\u00e9p v\u00e0 d\u00e1n \u0111\u01b0\u1eddng d\u1eabn n\u00e0y v\u00e0o tr\u00ecnh duy\u1ec7t:<br />
          <a href="${verifyUrl}" style="color: #aaa;">${verifyUrl}</a>
        </p>
      </div>
    `,
    text: `Ch\u00e0o M\u1eebng \u0110\u1ebfn V\u1edbi Linea Jewelry!\n\nVui l\u00f2ng x\u00e1c minh email b\u1eb1ng c\u00e1ch truy c\u1eadp li\u00ean k\u1ebft n\u00e0y:\n\n${verifyUrl}\n\nLi\u00ean k\u1ebft n\u00e0y s\u1ebd h\u1ebft h\u1ea1n sau 24 gi\u1edd. N\u1ebfu b\u1ea1n kh\u00f4ng t\u1ea1o t\u00e0i kho\u1ea3n, h\u00e3y b\u1ecf qua email n\u00e0y.`,
  };
}
