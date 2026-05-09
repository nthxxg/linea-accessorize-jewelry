/**
 * Order Service
 *
 * API calls for order creation, tracking, and history.
 *
 * Endpoints (Phase 2 backend implementation):
 *   POST /api/orders                  - Create new order
 *   GET  /api/orders                  - List customer's orders
 *   GET  /api/orders/:id              - Get order detail
 *   POST /api/orders/:id/cancel       - Cancel order (if PENDING)
 *   POST /api/vouchers/validate       - Validate voucher code
 */
import apiClient from './apiClient';
import type {
  Order,
  CreateOrderPayload,
  Voucher,
  PaginatedResponse,
  ApiSuccessResponse,
} from '@/types/api.types';

export const orderService = {
  /**
   * Place a new order
   */
  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    const { data } = await apiClient.post<ApiSuccessResponse<Order>>(
      '/orders',
      payload,
    );
    return data.data;
  },

  /**
   * Get paginated list of the current user's orders
   */
  async getMyOrders(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<PaginatedResponse<Order>> {
    const { data } = await apiClient.get<PaginatedResponse<Order>>('/orders/me', {
      params,
    });
    return data;
  },

  /**
   * Get a single order by ID
   */
  async getOrder(orderId: string): Promise<Order> {
    const { data } = await apiClient.get<ApiSuccessResponse<Order>>(
      `/orders/me/${orderId}`,
    );
    return data.data;
  },

  /**
   * Cancel an order. Allowed while status is PENDING / CONFIRMED / PACKAGING.
   * `reason` follows the convention "<CODE>: <text>" (e.g. "CHANGED_MIND: Tôi đổi ý").
   */
  async cancelOrder(orderId: string, reason: string): Promise<Order> {
    const { data } = await apiClient.put<ApiSuccessResponse<Order>>(
      `/orders/me/${orderId}/cancel`,
      { reason },
    );
    return data.data;
  },

  /**
   * Fetch all public vouchers visible on the storefront (no auth required)
   */
  async getPublicVouchers(): Promise<Voucher[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Voucher[]>>('/vouchers/public');
    return data.data;
  },

  /**
   * Validate a voucher code (check eligibility before placing order)
   */
  async validateVoucher(code: string, subtotal: number): Promise<Voucher> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ valid: boolean; voucher: Voucher }>>(
      '/vouchers/validate',
      { code, subtotal },
    );
    return data.data.voucher;
  },

  /**
   * Submit a return request for a delivered order
   */
  async requestReturn(orderId: string, payload: { reason: string; evidence?: string[] }): Promise<unknown> {
    const { data } = await apiClient.post(`/orders/me/${orderId}/return`, payload);
    return data;
  },

  /**
   * Upload return evidence images to Cloudinary
   * Returns array of image URLs
   */
  async uploadReturnEvidence(files: File[]): Promise<string[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const { data } = await apiClient.post<{ success: boolean; data: string[] }>('/returns/upload-evidence', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
};
