/**
 * Cart Store (Zustand + localStorage persist)
 *
 * Client-side shopping cart state management.
 * Cart data is persisted to localStorage so it survives page refresh.
 *
 * Supports variant products: items are keyed by productId + variantId.
 * Same product with different variants = separate cart entries.
 *
 * Usage:
 *   const { items, addItem, removeItem, total } = useCartStore();
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types/api.types';

function sameItem(a: CartItem, b: { productId: string; variantId?: string | null }): boolean {
  return a.productId === b.productId && (a.variantId ?? null) === (b.variantId ?? null);
}

interface CartState {
  // State
  items: CartItem[];

  // Actions
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string | null) => void;
  clearCart: () => void;
  replaceItems: (items: CartItem[]) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      /**
       * Add product to cart or increase quantity if already exists
       */
      addItem: (item, quantity = 1) => {
        const { items } = get();
        const existingIndex = items.findIndex((i) => sameItem(i, item));

        if (existingIndex >= 0) {
          // Product+variant already in cart → increase quantity (respect maxStock)
          const updated = [...items];
          const newQty = Math.min(
            updated[existingIndex].quantity + quantity,
            item.maxStock,
          );
          updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
          set({ items: updated });
        } else {
          // New product/variant → add to cart, clamped by maxStock so a stale
          // caller can't insert quantity > available stock.
          const clampedQty = Math.min(quantity, item.maxStock);
          set({ items: [...items, { ...item, quantity: clampedQty }] });
        }
      },

      /**
       * Remove product from cart entirely
       */
      removeItem: (productId, variantId) => {
        set({
          items: get().items.filter(
            (i) => !sameItem(i, { productId, variantId }),
          ),
        });
      },

      /**
       * Update quantity for a specific product+variant
       * Removes the item if quantity <= 0
       */
      updateQuantity: (productId, quantity, variantId) => {
        if (quantity <= 0) {
          get().removeItem(productId, variantId);
          return;
        }

        set({
          items: get().items.map((item) =>
            sameItem(item, { productId, variantId })
              ? { ...item, quantity: Math.min(quantity, item.maxStock) }
              : item,
          ),
        });
      },

      /**
       * Clear all items from cart (after successful order)
       */
      clearCart: () => set({ items: [] }),

      /**
       * Replace all cart items (used for server cart sync after login)
       */
      replaceItems: (items) => set({ items }),
    }),
    {
      name: 'linea-cart', // localStorage key
    },
  ),
);

// ─── Selector Helpers (use outside components too) ──────────

/** Total number of items in cart */
export const selectCartCount = (state: CartState) =>
  state.items.reduce((sum, item) => sum + item.quantity, 0);

/** Subtotal price */
export const selectCartSubtotal = (state: CartState) =>
  state.items.reduce((sum, item) => {
    const price = item.discountPrice ?? item.price;
    return sum + price * item.quantity;
  }, 0);
