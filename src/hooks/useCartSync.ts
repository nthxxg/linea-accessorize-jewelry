/**
 * Cart Sync Hook
 *
 * Syncs the local Zustand cart with the server cart for authenticated users.
 * - On login: merges local cart items into server cart, then replaces local with server state.
 * - On cart mutations (add/remove/update): mirrors changes to server if authenticated.
 * - On logout: stops syncing, local cart stays intact.
 */
import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { cartService } from '@/services/cartService';
import type { ServerCartItem } from '@/services/cartService';
import type { CartItem } from '@/types/api.types';

function serverItemToCartItem(item: ServerCartItem): CartItem {
  const primaryImage = item.product.images.find((img) => img.isPrimary);
  const imageUrl = primaryImage?.url ?? item.product.images[0]?.url ?? '/placeholder.svg';

  return {
    productId: item.productId,
    name: item.product.name,
    slug: item.product.slug,
    price: item.product.price,
    discountPrice: item.product.discountPrice,
    image: imageUrl,
    category: item.product.category.name,
    quantity: item.quantity,
    maxStock: item.product.stockQuantity,
  };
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

    const syncCart = async () => {
      try {
        const localItems = useCartStore.getState().items;

        // Push local items to server (server handles merging/dedup)
        for (const item of localItems) {
          try {
            await cartService.addToCart(item.productId, item.quantity);
          } catch {
            // Item may not exist on server or be out of stock — skip
          }
        }

        // Fetch the merged server cart
        const serverCart = await cartService.getCart();
        const merged = serverCart.items.map(serverItemToCartItem);
        useCartStore.getState().replaceItems(merged);
      } catch {
        // If server cart fails, keep using local cart silently
      }
    };

    syncCart();
  }, [isAuthenticated]);

  // Subscribe to cart changes and mirror to server
  useEffect(() => {
    if (!isAuthenticated) return;

    const unsubscribe = useCartStore.subscribe((state, prevState) => {
      if (!useAuthStore.getState().isAuthenticated) return;
      if (state.items === prevState.items) return;

      // Find what changed and sync to server
      const added = state.items.filter(
        (item) => !prevState.items.find((p) => p.productId === item.productId),
      );
      const removed = prevState.items.filter(
        (item) => !state.items.find((s) => s.productId === item.productId),
      );
      const updated = state.items.filter((item) => {
        const prev = prevState.items.find((p) => p.productId === item.productId);
        return prev && prev.quantity !== item.quantity;
      });

      // Fire-and-forget server sync
      for (const item of added) {
        cartService.addToCart(item.productId, item.quantity).catch(() => {});
      }
      for (const item of removed) {
        cartService.removeItem(item.productId).catch(() => {});
      }
      for (const item of updated) {
        cartService.updateItem(item.productId, item.quantity).catch(() => {});
      }
    });

    return unsubscribe;
  }, [isAuthenticated]);
}
