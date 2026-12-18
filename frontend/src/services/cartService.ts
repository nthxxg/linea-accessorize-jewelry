/**
 * Cart Service
 *
 * Server-side cart API for authenticated users.
 *
 * Endpoints:
 *   GET    /api/cart              - Get user's cart
 *   POST   /api/cart              - Add item to cart
 *   PUT    /api/cart/:productId   - Update cart item quantity
 *   DELETE /api/cart/:productId   - Remove item from cart
 *   DELETE /api/cart              - Clear entire cart
 */
import apiClient from './apiClient';
import type { ApiSuccessResponse } from '@/types/api.types';

export interface ServerCartItem {
  productId: string;
  variantId?: string | null;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    price: number | string; // Prisma Decimal arrives as a JSON string
    discountPrice?: number | string | null;
    stockQuantity: number;
    hasVariants: boolean;
    images: { url: string; altText?: string | null; isPrimary: boolean }[];
    category: { id: string; name: string; slug: string };
  };
  variant?: {
    id: string;
    sku: string;
    price: number | string;
    discountPrice?: number | string | null;
    stockQuantity: number;
    isActive: boolean;
    attributes: { name: string; value: string }[];
  } | null;
}

export interface ServerCart {
  items: ServerCartItem[];
}

export const cartService = {
  async getCart(): Promise<ServerCartItem[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<ServerCartItem[]>>('/cart');
    return data.data;
  },

  async addToCart(productId: string, quantity: number, variantId?: string | null): Promise<ServerCart> {
    const { data } = await apiClient.post<ApiSuccessResponse<ServerCart>>('/cart', {
      productId,
      quantity,
      variantId: variantId ?? undefined,
    });
    return data.data;
  },

  async updateItem(productId: string, quantity: number, variantId?: string | null): Promise<ServerCart> {
    const params = variantId ? { variantId } : {};
    const { data } = await apiClient.put<ApiSuccessResponse<ServerCart>>(
      `/cart/${productId}`,
      { quantity },
      { params },
    );
    return data.data;
  },

  async removeItem(productId: string, variantId?: string | null): Promise<ServerCart> {
    const params = variantId ? { variantId } : {};
    const { data } = await apiClient.delete<ApiSuccessResponse<ServerCart>>(
      `/cart/${productId}`,
      { params },
    );
    return data.data;
  },

  async clearCart(): Promise<void> {
    await apiClient.delete('/cart');
  },
};
