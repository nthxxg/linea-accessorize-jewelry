import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { env } from '../config/env.js';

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
