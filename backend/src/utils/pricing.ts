import { Prisma } from '@prisma/client';

export interface ResolvedPricingDecimal {
  price: Prisma.Decimal;
  discountPrice: Prisma.Decimal | null;
}

// Discount nằm ở cấp Product. Variant kế thừa product-level discount
// miễn là discount thực sự nhỏ hơn giá của variant đó.
// Xem docs/promotional-price-display-bug-analysis.md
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
