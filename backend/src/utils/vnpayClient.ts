import { VNPay, HashAlgorithm, ignoreLogger } from 'vnpay';
import { env } from '../config/env.js';

let cached: VNPay | null = null;

/**
 * Returns a singleton VNPay client configured from env vars.
 * The `vnpay` npm package handles the encoding pitfalls
 * (amount ×100, GMT+7 dates, %20 vs +, alphabetical sort, HMAC-SHA512)
 * that the previous manual implementation got wrong.
 *
 * Reference: https://vnpay.js.org/
 */
export function getVnpayClient(): VNPay {
  if (cached) return cached;

  if (!env.VNPAY_TMN_CODE || !env.VNPAY_SECRET_KEY) {
    throw new Error('VNPay is not configured (VNPAY_TMN_CODE/VNPAY_SECRET_KEY missing)');
  }

  cached = new VNPay({
    tmnCode: env.VNPAY_TMN_CODE,
    secureSecret: env.VNPAY_SECRET_KEY,
    vnpayHost: 'https://sandbox.vnpayment.vn',
    testMode: env.NODE_ENV !== 'production',
    hashAlgorithm: HashAlgorithm.SHA512,
    loggerFn: env.NODE_ENV === 'production' ? ignoreLogger : undefined,
  });

  return cached;
}
