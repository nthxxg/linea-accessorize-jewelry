export interface PriceInfo {
  effectivePrice: number;
  originalPrice: number;
  hasDiscount: boolean;
  discountPercent: number;
}

export function getPriceInfo(
  price: number,
  discountPrice?: number | null,
): PriceInfo {
  const hasDiscount =
    discountPrice != null && discountPrice > 0 && discountPrice < price;
  const effectivePrice = hasDiscount ? (discountPrice as number) : price;
  const discountPercent =
    hasDiscount && price > 0 ? Math.round(((price - effectivePrice) / price) * 100) : 0;
  return {
    effectivePrice,
    originalPrice: price,
    hasDiscount,
    discountPercent,
  };
}

export interface ResolvedPricing {
  price: number;
  discountPrice: number | null;
}

// Discount nằm ở cấp Product. Variant kế thừa product-level discount
// miễn là discount thực sự nhỏ hơn giá của variant đó.
export function resolveProductPricing(input: {
  productPrice: number;
  productDiscountPrice?: number | null;
  variantPrice?: number | null;
}): ResolvedPricing {
  const basePrice = input.variantPrice ?? input.productPrice;
  const candidate = input.productDiscountPrice ?? null;
  const isValid =
    candidate != null && candidate > 0 && candidate < basePrice;
  return {
    price: basePrice,
    discountPrice: isValid ? candidate : null,
  };
}
