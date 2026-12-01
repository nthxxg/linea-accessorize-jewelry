/**
 * Payment Service
 *
 * Frontend wrapper for VNPay payment-gateway endpoints.
 *
 * Endpoints:
 *   POST /api/payments/vnpay/create-url       - Generate signed VNPay redirect URL
 *   GET  /api/payments/vnpay/verify-return    - Verify return-URL signature (display-only)
 */
import apiClient from './apiClient';
import type {
  VNPayCreateUrlPayload,
  VNPayCreateUrlResponse,
  VNPayVerifyReturnResponse,
  ApiSuccessResponse,
} from '@/types/api.types';

export const paymentService = {
  /**
   * Ask the backend to build a signed VNPay payment URL for an existing
   * PENDING + VNPay order. The returned `paymentUrl` should be assigned to
   * `window.location.href` (full page navigation, not SPA route change).
   */
  async createVNPayUrl(payload: VNPayCreateUrlPayload): Promise<VNPayCreateUrlResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<VNPayCreateUrlResponse>>(
      '/payments/vnpay/create-url',
      payload,
    );
    return data.data;
  },

  /**
   * Verify the VNPay return-URL signature and read current payment state.
   * READ-ONLY — backend does not mutate Payment/Order from this call. The
   * authoritative status update happens via the IPN endpoint.
   *
   * Pass the URLSearchParams (or plain object) from the current /ket-qua-thanh-toan URL.
   */
  async verifyVNPayReturn(query: URLSearchParams | Record<string, string>): Promise<VNPayVerifyReturnResponse> {
    const params = query instanceof URLSearchParams
      ? Object.fromEntries(query.entries())
      : query;
    const { data } = await apiClient.get<ApiSuccessResponse<VNPayVerifyReturnResponse>>(
      '/payments/vnpay/verify-return',
      { params },
    );
    return data.data;
  },
};
