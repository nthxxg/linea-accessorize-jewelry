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

/** Common variables shared by all order emails */
function orderVariables(order: {
  orderCode: string;
  totalAmount: { toString(): string };
  recipientName: string;
  trackingNumber?: string | null;
}): Record<string, string> {
  return {
    customerName: order.recipientName,
    orderNumber: order.orderCode,
    orderTotal: `₫${Number(order.totalAmount).toLocaleString('vi-VN')}`,
    trackingNumber: order.trackingNumber || 'N/A',
    storeName: 'Linea Jewelry',
    supportEmail: 'care@linea.vn',
  };
}

/** Sent when a customer places a new order */
export async function sendOrderConfirmationEmail(
  to: string,
  order: { orderCode: string; totalAmount: { toString(): string }; recipientName: string },
): Promise<void> {
  await sendTemplateEmail('order-confirmation', to, orderVariables(order));
}

/** Sent when an order is shipped */
export async function sendShippingNotificationEmail(
  to: string,
  order: { orderCode: string; totalAmount: { toString(): string }; recipientName: string; trackingNumber?: string | null },
): Promise<void> {
  await sendTemplateEmail('shipping-notification', to, orderVariables(order));
}

/** Sent when an order is delivered */
export async function sendDeliveryConfirmationEmail(
  to: string,
  order: { orderCode: string; totalAmount: { toString(): string }; recipientName: string },
): Promise<void> {
  await sendTemplateEmail('delivery-confirmed', to, orderVariables(order));
}

/** Sent when an order is cancelled */
export async function sendOrderCancellationEmail(
  to: string,
  order: { orderCode: string; totalAmount: { toString(): string }; recipientName: string },
): Promise<void> {
  await sendTemplateEmail('order-cancelled', to, orderVariables(order));
}
