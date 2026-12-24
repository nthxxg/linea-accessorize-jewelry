// Self-check for voucher and refund money rules (LQ-55, LQ-56, LQ-61, LQ-90). No DB. Run: npx tsx src/utils/pricing.check.ts
import assert from 'node:assert/strict';
import { Prisma } from '@prisma/client';
import { SHIPPING_FEE, calculateMaxRefund, calculateVoucherDiscount } from './pricing.js';

const D = (n: number) => new Prisma.Decimal(n);
const calc = (type: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING', value: number, maxDiscount: number | null, subtotal: number) =>
  calculateVoucherDiscount({ type, value: D(value), maxDiscount: maxDiscount == null ? null : D(maxDiscount) }, D(subtotal), SHIPPING_FEE).toNumber();

assert.equal(SHIPPING_FEE.toNumber(), 30_000);
assert.equal(calc('PERCENTAGE', 50, 50_000, 800_000), 50_000); // LQ-55: capped
assert.equal(calc('PERCENTAGE', 10, null, 800_000), 80_000); // no cap
assert.equal(calc('FIXED_AMOUNT', 1_000_000, null, 800_000), 800_000); // LQ-56: capped at subtotal
assert.equal(800_000 + 30_000 - calc('FIXED_AMOUNT', 1_000_000, null, 800_000), 30_000); // still pays shipping
assert.equal(calc('FIXED_AMOUNT', 100_000, null, 800_000), 100_000);
assert.equal(calc('FREE_SHIPPING', 0, null, 800_000), 30_000);

// LQ-90: max refund
const maxRefund = (totalAmount: number, type?: 'PERCENTAGE' | 'FREE_SHIPPING') =>
  calculateMaxRefund({ totalAmount: D(totalAmount), shippingFee: SHIPPING_FEE, voucher: type ? { type } : null }).toNumber();

assert.equal(maxRefund(1_630_000), 1_600_000); // no voucher
assert.equal(maxRefund(780_000, 'PERCENTAGE'), 750_000);
assert.equal(maxRefund(800_000, 'FREE_SHIPPING'), 800_000); // shipping not subtracted twice
assert.equal(maxRefund(0), 0); // old order, paid 0
assert.equal(maxRefund(10_000), 0); // shipping fee above the total
assert.equal(maxRefund(1_134_991.5, 'PERCENTAGE'), 1_104_991); // fraction rounded down
console.log('pricing.check: all assertions passed');
