import rateLimit, { type Options } from 'express-rate-limit';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';

const noopLimiter: RequestHandler = (_req, _res, next) => next();

function conditionalRateLimit(options: Partial<Options>): RequestHandler {
  if (!env.RATE_LIMIT_ENABLED) return noopLimiter;
  return rateLimit(options);
}

if (!env.RATE_LIMIT_ENABLED) {
  console.warn('[Auth] Rate limiting DISABLED via RATE_LIMIT_ENABLED=false — chỉ dùng cho dev.');
}

export const signinRateLimiter = conditionalRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau.',
  },
});

export const emailRateLimiter = conditionalRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
  },
});
