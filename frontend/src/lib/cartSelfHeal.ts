/**
 * Cart Self-Heal
 *
 * Some cart entries in localStorage are stale: a stored `slug` may equal the
 * `productId` (legacy reorder bug) or the product may have been renamed since
 * the item was added. Either way, the link `/san-pham/<slug>` would 404.
 *
 * This utility quietly re-resolves stale entries against the current backend
 * state when the customer opens the cart drawer / cart page / checkout — so
 * the UI shows live names, slugs, and stock without requiring the user to
 * remove and re-add anything.
 *
 * It's idempotent and dedupes concurrent calls.
 */
import { productService } from "@/services/productService";
import { useCartStore } from "@/stores/cartStore";
import type { CartItem } from "@/types/api.types";

// CUID2 / cuid look like `c` followed by 20+ lowercase alphanumeric chars and
// no hyphens. Real product slugs are kebab-case Vietnamese strings, which
// always include hyphens for non-trivial names. This heuristic catches the
// "slug = productId" legacy bug without false positives on real slugs.
const CUID_LIKE = /^c[a-z0-9]{20,}$/;

export function isStaleSlug(slug: string | null | undefined, productId: string): boolean {
  if (!slug) return true;
  if (slug === productId) return true;
  if (CUID_LIKE.test(slug)) return true;
  return false;
}

let inFlight: Promise<void> | null = null;

export function runCartSelfHeal(): Promise<void> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const items = useCartStore.getState().items;
    const stale = items.filter((i) => isStaleSlug(i.slug, i.productId));
    if (stale.length === 0) return;

    const results = await Promise.all(
      stale.map(async (item) => {
        try {
          const live = await productService.getProductById(item.productId);
          return { item, live, error: null as unknown };
        } catch (error) {
          return { item, live: null, error };
        }
      }),
    );

    const updates = new Map<string, Partial<CartItem>>();
    for (const { item, live, error } of results) {
      const key = `${item.productId}-${item.variantId ?? ""}`;
      if (error || !live) {
        updates.set(key, { maxStock: 0 });
        continue;
      }
      const matched =
        live.hasVariants && item.variantId
          ? live.variants?.find((v) => v.id === item.variantId && v.isActive)
          : null;
      const primaryImage =
        live.images?.find((img) => img.isPrimary)?.url ?? live.images?.[0]?.url;
      updates.set(key, {
        slug: live.slug,
        name: live.name,
        image: primaryImage ?? item.image,
        price: matched?.price ?? live.price,
        discountPrice: matched?.discountPrice ?? live.discountPrice ?? null,
        // For variant products: if snapshot variantId no longer matches an
        // active variant, maxStock collapses to 0 → the cart row will show
        // disabled qty controls and checkout will refuse the line.
        maxStock: live.hasVariants
          ? matched?.stockQuantity ?? 0
          : live.stockQuantity,
      });
    }

    if (updates.size === 0) return;

    const currentItems = useCartStore.getState().items;
    const next = currentItems.map((it) => {
      const key = `${it.productId}-${it.variantId ?? ""}`;
      const upd = updates.get(key);
      return upd ? { ...it, ...upd } : it;
    });
    useCartStore.getState().replaceItems(next);
  })().finally(() => {
    inFlight = null;
  });

  return inFlight;
}
