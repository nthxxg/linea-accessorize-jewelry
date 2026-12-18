/**
 * Cart Sync Hook
 *
 * Syncs the local Zustand cart with the server cart for authenticated users.
 * - On login: pushes a GUEST cart (ownerId null) to the server once, then replaces local with server state.
 *   A cart already owned by this user (e.g. after F5) is only pulled, never pushed (LQ-65).
 * - On cart mutations (add/remove/update): mirrors changes to server if authenticated.
 * - On logout / session expiry: authStore clears the local cart AFTER isAuthenticated=false,
 *   so this subscriber skips it and the server cart is kept (LQ-35).
 */
import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { cartService } from '@/services/cartService';
import type { ServerCartItem } from '@/services/cartService';
import type { CartItem } from '@/types/api.types';

// LQ-65: server -> local sync must not echo back to the server
let applyingServerState = false;

function serverItemToCartItem(item: ServerCartItem): CartItem {
  const primaryImage = item.product.images.find((img) => img.isPrimary);
  const imageUrl = primaryImage?.url ?? item.product.images[0]?.url ?? '/placeholder.svg';

  // Use variant price/stock if available, otherwise product-level
  // Prisma Decimal is serialized as a string — coerce so comparisons like discountPrice < price work
  const price = Number(item.variant?.price ?? item.product.price);
  const rawDiscount = item.variant?.discountPrice ?? item.product.discountPrice;
  const discountPrice = rawDiscount == null ? null : Number(rawDiscount);
  const maxStock = item.variant?.stockQuantity ?? item.product.stockQuantity;

  const variantAttributes = item.variant?.attributes
    ? Object.fromEntries(item.variant.attributes.map((a) => [a.name, a.value]))
    : null;

  return {
    productId: item.productId,
    variantId: item.variantId ?? null,
    name: item.product.name,
    slug: item.product.slug,
    sku: item.variant?.sku ?? item.product.sku ?? null,
    price,
    discountPrice,
    image: imageUrl,
    category: item.product.category.name,
    quantity: item.quantity,
    maxStock,
    variantAttributes,
  };
}

function sameItem(a: CartItem, b: CartItem): boolean {
  return a.productId === b.productId && (a.variantId ?? null) === (b.variantId ?? null);
}

// LQ-65: run a cart write without mirroring it back to the server
function applyServer(fn: () => void) {
  applyingServerState = true;
  try {
    fn();
  } finally {
    applyingServerState = false;
  }
}

async function pullServerCart() {
  const serverItems = await cartService.getCart();
  const merged = serverItems.map(serverItemToCartItem);
  applyServer(() => useCartStore.getState().replaceItems(merged));
}

/** Exported for tests. */
export async function syncCart() {
  const userId = useAuthStore.getState().user?.id;
  if (!userId) return;
  const { ownerId, items: localItems } = useCartStore.getState();

  try {
    if (ownerId === userId) {
      // LQ-65: local cart is already a copy of this user's server cart (e.g. after F5).
      // addToCart INCREMENTS on the server, so pushing again would double it. Pull only.
      await pullServerCart();
    } else if (ownerId === null) {
      // LQ-65: guest cart → push it once, server merges into the user's cart.
      for (const item of localItems) {
        try {
          await cartService.addToCart(item.productId, item.quantity, item.variantId);
        } catch {
          // Product no longer available — remove stale item from local cart
          applyServer(() => useCartStore.getState().removeItem(item.productId, item.variantId));
        }
      }
      // LQ-65: mark owned before getCart, so a reload or failed getCart can't push twice
      useCartStore.getState().setOwner(userId);
      await pullServerCart();
    } else {
      // LQ-65: another user's (or legacy unknown) copy → drop it locally, never push it.
      // Guarded so the subscriber doesn't delete those rows from this user's server cart.
      applyServer(() => useCartStore.getState().clearCart());
      await pullServerCart();
      useCartStore.getState().setOwner(userId);
    }
  } catch (err) {
    // Keep the local cart, but surface the failure
    console.warn('[useCartSync] Không thể đồng bộ giỏ hàng từ server:', err);
  }
}

export function useCartSync() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasSynced = useRef(false);

  // On login, merge local cart to server and fetch combined cart
  useEffect(() => {
    if (!isAuthenticated) {
      hasSynced.current = false;
      return;
    }

    if (hasSynced.current) return;
    hasSynced.current = true;

    syncCart();
  }, [isAuthenticated]);

  // Subscribe to cart changes and mirror to server
  useEffect(() => {
    if (!isAuthenticated) return;

    const unsubscribe = useCartStore.subscribe((state, prevState) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      if (applyingServerState) return;
      if (state.items === prevState.items) return;

      // Find what changed and sync to server
      const added = state.items.filter(
        (item) => !prevState.items.find((p) => sameItem(p, item)),
      );
      const removed = prevState.items.filter(
        (item) => !state.items.find((s) => sameItem(s, item)),
      );
      const updated = state.items.filter((item) => {
        const prev = prevState.items.find((p) => sameItem(p, item));
        return prev && prev.quantity !== item.quantity;
      });

      // Fire-and-forget server sync
      for (const item of added) {
        cartService.addToCart(item.productId, item.quantity, item.variantId).catch(() => {});
      }
      for (const item of removed) {
        cartService.removeItem(item.productId, item.variantId).catch(() => {});
      }
      for (const item of updated) {
        cartService.updateItem(item.productId, item.quantity, item.variantId).catch(() => {});
      }
    });

    return unsubscribe;
  }, [isAuthenticated]);
}
