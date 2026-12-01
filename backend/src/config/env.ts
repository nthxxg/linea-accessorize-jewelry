import dotenv from 'dotenv';
dotenv.config();

export const env = {
  PORT: parseInt(process.env.PORT || '3001'),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:8080',
  // SMTP email
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587'),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || '',
  // Return policy
  RETURN_WINDOW_DAYS: parseInt(process.env.RETURN_WINDOW_DAYS || '7'),
  // Frontend URL for email links
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:8080',
  // VNPay payment gateway
  VNPAY_TMN_CODE: process.env.VNPAY_TMN_CODE || '',
  VNPAY_SECRET_KEY: process.env.VNPAY_SECRET_KEY || '',
  VNPAY_URL: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  VNPAY_RETURN_URL: process.env.VNPAY_RETURN_URL || '',
  // Public URL VNPay calls server-to-server for IPN. In dev, this must be a tunnel
  // (e.g. ngrok) — localhost is not reachable from VNPay's servers.
  VNPAY_IPN_URL: process.env.VNPAY_IPN_URL || '',
  // How long a generated payment URL is valid before VNPay rejects it as expired.
  VNPAY_PAYMENT_EXPIRES_MINUTES: parseInt(process.env.VNPAY_PAYMENT_EXPIRES_MINUTES || '15'),
  // Enable cron jobs (cleanup expired tokens). Disabled by default to avoid running during tests.
  ENABLE_CRON: process.env.ENABLE_CRON === 'true',
  // Enable rate limiting for authentication endpoints (login, forgot password, resend verification).
  // Set to 'false' when you need to test email verification multiple times in a development environment.
  RATE_LIMIT_ENABLED: process.env.RATE_LIMIT_ENABLED !== 'false',
};