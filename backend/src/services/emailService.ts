import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import prisma from '../config/database.js';
import { buildEmailFromTemplate } from '../utils/emailTemplates.js';

let transporter: Transporter;

export async function initMailer(): Promise<void> {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    // Real SMTP configured — use it
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
    console.log(`Mail: using ${env.SMTP_HOST}:${env.SMTP_PORT}`);
  } else {
    // No SMTP config — create Ethereal test account
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('Mail: using Ethereal test account (no real emails sent)');
    console.log(`  Ethereal user: ${testAccount.user}`);
  }
}

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const info = await transporter.sendMail({
    from: env.SMTP_FROM || '"Linea Jewelry" <noreply@lineajewelry.com>',
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });

  // Log Ethereal preview URL in dev
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log(`Email preview: ${previewUrl}`);
  }
}

// ─── Template-based email sending ───────────────────────────────────────────

/**
 * Sends a transactional email using a stored template.
 * Falls back silently if the template is inactive or doesn't exist.
 */
async function sendTemplateEmail(
  slug: string,
  to: string,
  variables: Record<string, string>,
): Promise<void> {
  try {
    const template = await prisma.emailTemplate.findUnique({ where: { slug } });
    if (!template || !template.isActive) return;

    const email = buildEmailFromTemplate(template.subject, template.body, variables);
    await sendEmail({ to, ...email });
  } catch (err) {
    console.error(`[EmailService] Failed to send "${slug}" email to ${to}:`, (err as Error).message);
  }
}

// ─── Order email data types ─────────────────────────────────────────────────

interface OrderEmailItem {
  productName: string;
  productImage?: string | null;
  variantAttributes?: string | null;
  quantity: number;
  unitPrice: { toString(): string };
  totalPrice: { toString(): string };
}

interface OrderEmailData {
  orderCode: string;
  totalAmount: { toString(): string };
  subtotal: { toString(): string };
  shippingFee: { toString(): string };
  discountAmount: { toString(): string };
  recipientName: string;
  recipientPhone: string;
  shippingProvince: string;
  shippingDistrict: string;
  shippingWard: string;
  shippingAddress: string;
  trackingNumber?: string | null;
  createdAt: Date;
  deliveredAt?: Date | null;
  items: OrderEmailItem[];
  payment?: { method: string; status: string } | null;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatVND(value: { toString(): string }): string {
  return `${Number(value).toLocaleString('vi-VN')}\u0111`;
}

function paymentMethodLabel(method: string): string {
  switch (method) {
    case 'COD': return 'Thanh to\u00e1n khi nh\u1eadn h\u00e0ng (COD)';
    case 'VNPAY': return 'Thanh to\u00e1n qua VNPay';
    case 'BANK_TRANSFER': return 'Chuy\u1ec3n kho\u1ea3n ng\u00e2n h\u00e0ng';
    default: return method;
  }
}

function paymentNote(order: OrderEmailData): string {
  const method = order.payment?.method;
  const status = order.payment?.status;
  const total = formatVND(order.totalAmount);

  if (method === 'COD') {
    return `Vui l\u00f2ng chu\u1ea9n b\u1ecb s\u1ed1 ti\u1ec1n ${total} khi nh\u1eadn h\u00e0ng.`;
  }
  if (method === 'VNPAY') {
    if (status === 'PAID') {
      return `B\u1ea1n \u0111\u00e3 thanh to\u00e1n th\u00e0nh c\u00f4ng ${total} qua VNPay.`;
    }
    return `Vui l\u00f2ng ho\u00e0n t\u1ea5t thanh to\u00e1n qua VNPay \u0111\u1ec3 \u0111\u01a1n h\u00e0ng \u0111\u01b0\u1ee3c x\u1eed l\u00fd.`;
  }
  if (method === 'BANK_TRANSFER') {
    return 'Vui l\u00f2ng chuy\u1ec3n kho\u1ea3n theo th\u00f4ng tin \u0111\u00e3 cung c\u1ea5p.';
  }
  return '';
}

function cancellationPaymentNote(order: OrderEmailData): string {
  const method = order.payment?.method;
  const status = order.payment?.status;

  // After cancellation, online-paid orders move PAID \u2192 REFUND_PENDING (admin will
  // confirm the actual transfer). Both states should advise the customer about the
  // refund timeline, so the email mirrors the in-app cancel dialog.
  if (
    (method === 'VNPAY' || method === 'BANK_TRANSFER') &&
    (status === 'PAID' || status === 'REFUND_PENDING')
  ) {
    return `Ho\u00e0n ti\u1ec1n ${formatVND(order.totalAmount)} s\u1ebd \u0111\u01b0\u1ee3c x\u1eed l\u00fd trong 3\u20135 ng\u00e0y l\u00e0m vi\u1ec7c.`;
  }
  return '';
}

function parseVariantAttributes(json: string | null | undefined): string {
  if (!json) return '';
  try {
    const attrs = JSON.parse(json) as Record<string, string>;
    return Object.entries(attrs).map(([k, v]) => `${k}: ${v}`).join(', ');
  } catch {
    return json;
  }
}

/**
 * Builds an HTML table of order items for email.
 */
function buildOrderItemsHtml(items: OrderEmailItem[]): string {
  const rows = items.map((item) => {
    const variant = parseVariantAttributes(item.variantAttributes);
    const variantHtml = variant
      ? `<br /><span style="color: #888; font-size: 13px;">${variant}</span>`
      : '';

    return `
      <tr>
        <td style="padding: 10px 8px; border-bottom: 1px solid #eee;">
          <strong>${item.productName}</strong>${variantHtml}
        </td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #eee; text-align: right;">${formatVND(item.unitPrice)}</td>
        <td style="padding: 10px 8px; border-bottom: 1px solid #eee; text-align: right;">${formatVND(item.totalPrice)}</td>
      </tr>`;
  }).join('');

  return `
<table style="width: 100%; border-collapse: collapse; font-size: 14px; margin: 10px 0;">
  <thead>
    <tr style="background-color: #f8f8f8;">
      <th style="padding: 10px 8px; text-align: left; border-bottom: 2px solid #ddd;">S\u1ea3n ph\u1ea9m</th>
      <th style="padding: 10px 8px; text-align: center; border-bottom: 2px solid #ddd;">SL</th>
      <th style="padding: 10px 8px; text-align: right; border-bottom: 2px solid #ddd;">\u0110\u01a1n gi\u00e1</th>
      <th style="padding: 10px 8px; text-align: right; border-bottom: 2px solid #ddd;">Th\u00e0nh ti\u1ec1n</th>
    </tr>
  </thead>
  <tbody>${rows}
  </tbody>
</table>`;
}

/**
 * Builds a plain-text version of order items for the text email.
 */
function buildOrderItemsText(items: OrderEmailItem[]): string {
  return items.map((item) => {
    const variant = parseVariantAttributes(item.variantAttributes);
    const variantStr = variant ? ` (${variant})` : '';
    return `  - ${item.productName}${variantStr}  x${item.quantity}  ${formatVND(item.unitPrice)}  = ${formatVND(item.totalPrice)}`;
  }).join('\n');
}

/** Build full variables map from order data */
function orderVariables(order: OrderEmailData): Record<string, string> {
  const fullAddress = [
    order.shippingAddress,
    order.shippingWard,
    order.shippingDistrict,
    order.shippingProvince,
  ].filter(Boolean).join(', ');

  return {
    customerName: order.recipientName,
    orderNumber: order.orderCode,
    orderTotal: formatVND(order.totalAmount),
    subtotal: formatVND(order.subtotal),
    shippingFee: formatVND(order.shippingFee),
    discountAmount: formatVND(order.discountAmount),
    shippingAddress: fullAddress,
    recipientPhone: order.recipientPhone,
    paymentMethod: order.payment ? paymentMethodLabel(order.payment.method) : 'N/A',
    paymentNote: paymentNote(order),
    orderDate: order.createdAt.toLocaleDateString('vi-VN'),
    trackingNumber: order.trackingNumber || 'N/A',
    orderItemsHtml: buildOrderItemsHtml(order.items),
    orderItemsText: buildOrderItemsText(order.items),
    storeName: 'Linea Jewelry',
    supportEmail: 'care@linea.vn',
  };
}

// ─── Public email functions ─────────────────────────────────────────────────

/** Sent when a customer places a new order */
export async function sendOrderConfirmationEmail(
  to: string,
  order: OrderEmailData,
): Promise<void> {
  await sendTemplateEmail('order-confirmation', to, orderVariables(order));
}

/** Sent when an order is cancelled */
export async function sendOrderCancellationEmail(
  to: string,
  order: OrderEmailData,
): Promise<void> {
  const vars = orderVariables(order);
  // Override paymentNote with cancellation-specific note
  const cancelNote = cancellationPaymentNote(order);
  if (cancelNote) {
    vars.paymentNote = cancelNote;
  }
  await sendTemplateEmail('order-cancelled', to, vars);
}

/** Sent when order is delivered to customer */
export async function sendOrderDeliveredEmail(
  to: string,
  order: OrderEmailData,
): Promise<void> {
  const vars = orderVariables(order);
  vars.deliveryDate = (order.deliveredAt ?? new Date()).toLocaleDateString('vi-VN');
  await sendTemplateEmail('delivery-confirmed', to, vars);
}

/** Sent when VNPay payment succeeds (callback) */
export async function sendVNPayPaymentSuccessEmail(
  to: string,
  order: OrderEmailData,
): Promise<void> {
  await sendTemplateEmail('vnpay-payment-success', to, orderVariables(order));
}

// ─── Return/refund email functions ────────────────────────────────────────

interface ReturnEmailData {
  orderCode: string;
  customerName: string;
  adminNotes?: string | null;
  refundAmount?: number | string | null;
  refundMethod?: string | null;
}

function refundMethodLabel(method: string | null | undefined): string {
  switch (method) {
    case 'ORIGINAL': return 'Hoàn về phương thức thanh toán gốc';
    case 'STORE_CREDIT': return 'Tín dụng cửa hàng';
    case 'BANK_TRANSFER': return 'Chuyển khoản ngân hàng';
    default: return method || 'N/A';
  }
}

function formatReturnVND(value: number | string | null | undefined): string {
  if (value == null) return 'N/A';
  return `${Number(value).toLocaleString('vi-VN')}đ`;
}

/** Sent when a return request is approved */
export async function sendReturnApprovedEmail(
  to: string,
  data: ReturnEmailData,
): Promise<void> {
  await sendTemplateEmail('return-approved', to, {
    customerName: data.customerName,
    orderNumber: data.orderCode,
    refundAmount: formatReturnVND(data.refundAmount),
    storeName: 'Linea Jewelry',
    supportEmail: 'care@linea.vn',
  });
}

/** Sent when a return request is rejected */
export async function sendReturnRejectedEmail(
  to: string,
  data: ReturnEmailData,
): Promise<void> {
  await sendTemplateEmail('return-rejected', to, {
    customerName: data.customerName,
    orderNumber: data.orderCode,
    adminNotes: data.adminNotes || 'Không có lý do cụ thể',
    storeName: 'Linea Jewelry',
    supportEmail: 'care@linea.vn',
  });
}

/** Sent when a refund has been processed */
export async function sendReturnRefundCompletedEmail(
  to: string,
  data: ReturnEmailData,
): Promise<void> {
  await sendTemplateEmail('return-refund-completed', to, {
    customerName: data.customerName,
    orderNumber: data.orderCode,
    refundAmount: formatReturnVND(data.refundAmount),
    refundMethod: refundMethodLabel(data.refundMethod),
    storeName: 'Linea Jewelry',
    supportEmail: 'care@linea.vn',
  });
}
