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
   * Cancel an order (only if status is PENDING)
   */
  async cancelOrder(orderId: string): Promise<Order> {
    const { data } = await apiClient.put<ApiSuccessResponse<Order>>(
      `/orders/me/${orderId}/cancel`,
    );
    return data.data;
  },

  /**
   * Validate a voucher code (check eligibility before placing order)
   */
  async validateVoucher(code: string): Promise<Voucher> {
    const { data } = await apiClient.post<ApiSuccessResponse<Voucher>>(
      '/vouchers/validate',
      { code },
    );
    return data.data;
  },
};
