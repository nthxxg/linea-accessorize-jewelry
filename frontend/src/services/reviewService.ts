/**
 * Review Service
 *
 * Endpoints:
 *   GET    /api/reviews/product/:productId - Get reviews for a product
 *   POST   /api/reviews                    - Create review
 *   PUT    /api/reviews/:id                - Update review
 *   DELETE /api/reviews/:id                - Delete review
 */
import apiClient from './apiClient';
import type { Review, PaginatedResponse, ApiSuccessResponse } from '@/types/api.types';

export interface CreateReviewPayload {
  productId: string;
  rating: number;
  comment?: string;
}

export const reviewService = {
  async getProductReviews(
    productId: string,
    params?: { page?: number; limit?: number },
  ): Promise<PaginatedResponse<Review>> {
    const { data } = await apiClient.get<PaginatedResponse<Review>>(
      `/reviews/product/${productId}`,
      { params },
    );
    return data;
  },

  async createReview(payload: CreateReviewPayload): Promise<Review> {
    const { data } = await apiClient.post<ApiSuccessResponse<Review>>('/reviews', payload);
    return data.data;
  },

  async updateReview(id: string, payload: Partial<CreateReviewPayload>): Promise<Review> {
    const { data } = await apiClient.put<ApiSuccessResponse<Review>>(`/reviews/${id}`, payload);
    return data.data;
  },

  async deleteReview(id: string): Promise<void> {
    await apiClient.delete(`/reviews/${id}`);
  },

  async reportReview(id: string, payload: { reason: string; details?: string }): Promise<void> {
    await apiClient.post(`/reviews/${id}/report`, payload);
  },
};
