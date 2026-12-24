import { Prisma, type Order, type Voucher } from '@prisma/client';

export interface ResolvedPricingDecimal {
  price: Prisma.Decimal;
  discountPrice: Prisma.Decimal | null;
}

// The discount is applied at the Product level. Variants inherit the product-level discount
// As long as the discount is actually less than the price of that variant.

export function resolveProductPricing(input: {
  productPrice: Prisma.Decimal;
  productDiscountPrice?: Prisma.Decimal | null;
  variantPrice?: Prisma.Decimal | null;
}): ResolvedPricingDecimal {
  const basePrice = input.variantPrice ?? input.productPrice;
  const candidate = input.productDiscountPrice ?? null;
  const isValid =
    candidate != null && candidate.gt(0) && candidate.lt(basePrice);
  return {
    price: basePrice,
    discountPrice: isValid ? candidate : null,
  };
}

// LQ-61: shipping fee is decided by the server only (flat rate, same as frontend Checkout.tsx SHIPPING_FEE).
export const SHIPPING_FEE = new Prisma.Decimal(30_000);

// Single source of truth for voucher discounts, used by validateVoucher (preview) and createOrder (saved order).
export function calculateVoucherDiscount(
  voucher: Pick<Voucher, 'type' | 'value' | 'maxDiscount'>,
  subtotal: Prisma.Decimal,
  shippingFee: Prisma.Decimal,
): Prisma.Decimal {
  // LQ-55: PERCENTAGE = subtotal × value / 100, capped at maxDiscount when set.
  if (voucher.type === 'PERCENTAGE') {
    const discount = subtotal.mul(voucher.value).div(100);
    return voucher.maxDiscount != null ? Prisma.Decimal.min(discount, voucher.maxDiscount) : discount;
  }
  // LQ-56: FIXED_AMOUNT never exceeds the subtotal, so it never discounts shipping.
  if (voucher.type === 'FIXED_AMOUNT') return Prisma.Decimal.min(voucher.value, subtotal);
  // FREE_SHIPPING: the reduction is exactly the shipping fee.
  return shippingFee;
}

// LQ-90: max refund = what the customer paid for the goods, without shipping, never below 0.
export function calculateMaxRefund(
  order: Pick<Order, 'totalAmount' | 'shippingFee'> & { voucher: Pick<Voucher, 'type'> | null },
): Prisma.Decimal {
  // FREE_SHIPPING already cancelled the shipping fee, so it is not subtracted again.
  const paidForGoods =
    order.voucher?.type === 'FREE_SHIPPING' ? order.totalAmount : order.totalAmount.sub(order.shippingFee);
  // Rounded down: refunds are whole VND, but a PERCENTAGE discount can leave a fraction.
  return Prisma.Decimal.max(paidForGoods, 0).floor();
}
