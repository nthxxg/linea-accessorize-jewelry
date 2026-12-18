import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/services/cartService', () => ({
  cartService: {
    getCart: vi.fn(async () => []),
    addToCart: vi.fn(async () => {}),
    removeItem: vi.fn(async () => {}),
    updateItem: vi.fn(async () => {}),
  },
}));

import { syncCart } from './useCartSync';
import { cartService } from '@/services/cartService';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore, LEGACY_OWNER } from '@/stores/cartStore';
import type { CartItem, User } from '@/types/api.types';

const item = {
  productId: 'p1', variantId: null, name: 'Ring', slug: 'ring', sku: null, price: 100,
  discountPrice: null, image: '', category: 'Rings', quantity: 1, maxStock: 5,
  variantAttributes: null,
} as CartItem;

function setup(ownerId: string | null) {
  vi.clearAllMocks();
  useAuthStore.setState({ user: { id: 'u1' } as User, isAuthenticated: true });
  useCartStore.setState({ items: [item], ownerId });
}

describe('syncCart (LQ-65)', () => {
  beforeEach(() => localStorage.clear());

  it('does not push when the local cart already belongs to this user (F5)', async () => {
    setup('u1');
    await syncCart();
    expect(cartService.addToCart).not.toHaveBeenCalled();
    expect(cartService.getCart).toHaveBeenCalledTimes(1);
  });

  it('pushes a guest cart once and takes ownership', async () => {
    setup(null);
    await syncCart();
    expect(cartService.addToCart).toHaveBeenCalledTimes(1);
    expect(useCartStore.getState().ownerId).toBe('u1');
  });

  it.each(['u2', LEGACY_OWNER])('drops a stale cart of owner %s without pushing', async (owner) => {
    setup(owner);
    await syncCart();
    expect(cartService.addToCart).not.toHaveBeenCalled();
    expect(useCartStore.getState().ownerId).toBe('u1');
  });
});
