import { env } from '../config/env.js';

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export function passwordResetEmail(token: string): EmailTemplate {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${token}`;

  return {
    subject: 'Reset Your Password - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; font-size: 24px;">Reset Your Password</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">
          You requested a password reset for your Linea Jewelry account. Click the button below to choose a new password:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}"
             style="display: inline-block; padding: 14px 28px; background-color: #333; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: bold;">
            Reset Password
          </a>
        </div>
        <p style="color: #888; font-size: 14px; line-height: 1.5;">
          This link expires in <strong>15 minutes</strong>. If you didn't request this, you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #aaa; font-size: 12px;">
          If the button doesn't work, copy and paste this URL into your browser:<br />
          <a href="${resetUrl}" style="color: #aaa;">${resetUrl}</a>
        </p>
      </div>
    `,
    text: `Reset Your Password - Linea Jewelry\n\nYou requested a password reset. Visit this link to choose a new password:\n\n${resetUrl}\n\nThis link expires in 15 minutes. If you didn't request this, ignore this email.`,
  };
}

export function emailVerificationEmail(token: string): EmailTemplate {
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`;

  return {
    subject: 'Verify Your Email - Linea Jewelry',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #333; font-size: 24px;">Welcome to Linea Jewelry!</h1>
        <p style="color: #555; font-size: 16px; line-height: 1.5;">
          Thank you for creating an account. Please verify your email address by clicking the button below:
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyUrl}"
             style="display: inline-block; padding: 14px 28px; background-color: #333; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: bold;">
            Verify Email
          </a>
        </div>
        <p style="color: #888; font-size: 14px; line-height: 1.5;">
          This link expires in <strong>24 hours</strong>. If you didn't create an account, you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #aaa; font-size: 12px;">
          If the button doesn't work, copy and paste this URL into your browser:<br />
          <a href="${verifyUrl}" style="color: #aaa;">${verifyUrl}</a>
        </p>
      </div>
    `,
    text: `Welcome to Linea Jewelry!\n\nPlease verify your email by visiting this link:\n\n${verifyUrl}\n\nThis link expires in 24 hours. If you didn't create an account, ignore this email.`,
  };
}
