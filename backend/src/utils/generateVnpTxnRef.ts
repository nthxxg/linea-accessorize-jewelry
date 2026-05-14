import crypto from 'crypto';

/**
 * Generates a VNPay txn ref of the form `${orderCode}-${nonce6}`.
 *
 * VNPay requires `vnp_TxnRef` to be unique per merchant per day. We use the
 * order code (already unique) to keep the ref correlated with the order, and
 * append a 6-char nonce so a "Thanh toán lại" (retry) on the same order
 * doesn't reuse a previous day's ref.
 *
 * Example: ORD-20260510-001-A3F2BC
 */
export function generateVnpTxnRef(orderCode: string): string {
  const nonce = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${orderCode}-${nonce}`;
}
