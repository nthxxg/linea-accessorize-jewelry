/**
 * Wishlist Service
 *
 * Endpoints:
 *   GET    /api/wishlist              - Get user's wishlist
 *   POST   /api/wishlist/:productId   - Add product to wishlist
 *   DELETE /api/wishlist/:productId   - Remove product from wishlist
 */
import apiClient from './apiClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { ProductListItem } from '@/types/api.types';

export interface WishlistItemResponse {
  id: string;
  productId: string;
  product: ProductListItem;
  createdAt: string;
}

export const wishlistService = {
  async getWishlist(): Promise<WishlistItemResponse[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<WishlistItemResponse[]>>('/wishlist');
    return data.data;
  },

  async addToWishlist(productId: string): Promise<void> {
    await apiClient.post(`/wishlist/${productId}`);
  },

  async removeFromWishlist(productId: string): Promise<void> {
    await apiClient.delete(`/wishlist/${productId}`);
  },
};
