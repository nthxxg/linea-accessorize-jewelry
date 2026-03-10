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
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    discountPrice?: number | null;
    stockQuantity: number;
    images: { url: string; altText?: string | null; isPrimary: boolean }[];
    category: { id: string; name: string; slug: string };
  };
}

export interface ServerCart {
  items: ServerCartItem[];
}

export const cartService = {
  async getCart(): Promise<ServerCart> {
    const { data } = await apiClient.get<ApiSuccessResponse<ServerCart>>('/cart');
    return data.data;
  },

  async addToCart(productId: string, quantity: number): Promise<ServerCart> {
    const { data } = await apiClient.post<ApiSuccessResponse<ServerCart>>('/cart', {
      productId,
      quantity,
    });
    return data.data;
  },

  async updateItem(productId: string, quantity: number): Promise<ServerCart> {
    const { data } = await apiClient.put<ApiSuccessResponse<ServerCart>>(
      `/cart/${productId}`,
      { quantity },
    );
    return data.data;
  },

  async removeItem(productId: string): Promise<ServerCart> {
    const { data } = await apiClient.delete<ApiSuccessResponse<ServerCart>>(
      `/cart/${productId}`,
    );
    return data.data;
  },

  async clearCart(): Promise<void> {
    await apiClient.delete('/cart');
  },
};
