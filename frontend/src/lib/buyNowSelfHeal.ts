/**
 * Buy Now Self-Heal
 *
 * Refetch product/variant for an in-flight Buy Now item on Checkout mount
 * so stale stock from a long-paused tab (sessionStorage) or out-of-band
 * admin edits (price/stock changed, variant deactivated) is reconciled
 * BEFORE the user fills the form.
 *
 * Mirrors `runCartSelfHeal` but scoped to a single item passed by navigation
 * state / sessionStorage instead of the Zustand cart store.
 */
import { productService } from "@/services/productService";

export const BUY_NOW_STORAGE_KEY = "buyNowItem";
export const BUY_NOW_AUTH_PENDING_KEY = "buyNowAuthPending";

/**
 * Erase any in-flight Buy Now session from sessionStorage.
 *
 * Call this at every cart→checkout entry point so a previously abandoned Buy
 * Now item can't hijack the cart flow on `/thanh-toan`. Also consumed by
 * Checkout itself on successful order placement.
 */
export function clearBuyNowSession(): void {
  sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
  sessionStorage.removeItem(BUY_NOW_AUTH_PENDING_KEY);
}

export type BuyNowSelfHealStatus = "ok" | "clamped" | "unavailable";

export interface BuyNowSelfHealResult {
  status: BuyNowSelfHealStatus;
  /** Latest stock for the variant (0 if variant became inactive / product missing). */
  newMaxStock: number;
  /** Quantity clamped to the latest stock (>= 1). */
  newQty: number;
  /** Latest price (variant override if applicable) — for "ok" too, so the
   *  order total reflects current pricing if it changed. */
  newPrice: number;
  newDiscountPrice: number | null;
}

interface BuyNowSelfHealInput {
  productId: string;
  variantId: string | null | undefined;
  currentQty: number;
}

export async function runBuyNowSelfHeal({
  productId,
  variantId,
  currentQty,
}: BuyNowSelfHealInput): Promise<BuyNowSelfHealResult> {
  // Lets the caller catch and skip the update if the API fails — keeping the
  // current snapshot is safer than fabricating stock/price values, and the
  // backend will still validate at order submit time.
  const live = await productService.getProductById(productId);

  if (live.hasVariants && variantId) {
    const matched = live.variants?.find((v) => v.id === variantId && v.isActive);
    if (!matched) {
      return {
        status: "unavailable",
        newMaxStock: 0,
        newQty: 1,
        newPrice: live.price,
        newDiscountPrice: live.discountPrice ?? null,
      };
    }
    const stock = matched.stockQuantity;
    if (stock <= 0) {
      return {
        status: "unavailable",
        newMaxStock: 0,
        newQty: 1,
        newPrice: matched.price,
        newDiscountPrice: live.discountPrice ?? null,
      };
    }
    const clampedQty = Math.min(currentQty, stock);
    return {
      status: clampedQty < currentQty ? "clamped" : "ok",
      newMaxStock: stock,
      newQty: clampedQty,
      newPrice: matched.price,
      newDiscountPrice: live.discountPrice ?? null,
    };
  }

  const stock = live.stockQuantity;
  if (stock <= 0) {
    return {
      status: "unavailable",
      newMaxStock: 0,
      newQty: 1,
      newPrice: live.price,
      newDiscountPrice: live.discountPrice ?? null,
    };
  }
  const clampedQty = Math.min(currentQty, stock);
  return {
    status: clampedQty < currentQty ? "clamped" : "ok",
    newMaxStock: stock,
    newQty: clampedQty,
    newPrice: live.price,
    newDiscountPrice: live.discountPrice ?? null,
  };
}
