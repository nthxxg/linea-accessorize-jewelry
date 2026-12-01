import { Prisma } from '@prisma/client';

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
