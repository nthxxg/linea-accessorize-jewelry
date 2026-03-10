/**
 * Cart Store (Zustand + localStorage persist)
 *
 * Client-side shopping cart state management.
 * Cart data is persisted to localStorage so it survives page refresh.
 *
 * Design decision: Cart is client-side only (not synced to server).
 * When the user places an order, the cart items are sent to the
 * POST /api/orders endpoint. The backend validates stock at order time.
 *
 * Usage:
 *   const { items, addItem, removeItem, total } = useCartStore();
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/types/api.types';

interface CartState {
  // State
  items: CartItem[];

  // Actions
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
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
        const existingIndex = items.findIndex((i) => i.productId === item.productId);

        if (existingIndex >= 0) {
          // Product already in cart → increase quantity (respect maxStock)
          const updated = [...items];
          const newQty = Math.min(
            updated[existingIndex].quantity + quantity,
            item.maxStock,
          );
          updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
          set({ items: updated });
        } else {
          // New product → add to cart
          set({ items: [...items, { ...item, quantity }] });
        }
      },

      /**
       * Remove product from cart entirely
       */
      removeItem: (productId) => {
        set({ items: get().items.filter((i) => i.productId !== productId) });
      },

      /**
       * Update quantity for a specific product
       * Removes the item if quantity <= 0
       */
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }

        set({
          items: get().items.map((item) =>
            item.productId === productId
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
