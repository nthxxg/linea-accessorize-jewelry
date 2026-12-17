// Self-check for voucher money rules (LQ-55, LQ-56, LQ-61). No DB. Run: npx tsx src/utils/pricing.check.ts
import assert from 'node:assert/strict';
import { Prisma } from '@prisma/client';
import { SHIPPING_FEE, calculateVoucherDiscount } from './pricing.js';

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
console.log('pricing.check: all assertions passed');
