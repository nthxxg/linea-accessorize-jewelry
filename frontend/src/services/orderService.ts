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
import { uploadToCloudinary, type CloudinarySignedParams } from './cloudinaryUpload';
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
   * Upload return evidence (images and/or one short video).
   *
   * Tries DIRECT upload to Cloudinary first (frontend → Cloudinary CDN) so the
   * file doesn't make a double trip through our backend — this is the only way
   * uploads complete on slow connections like Slow 3G. If direct upload fails
   * (CORS, quota, firewall), falls back to the legacy proxy endpoint.
   *
   * @param files     - validated File[] (size/type/duration checked by caller)
   * @param orderId   - the order this evidence belongs to (used for folder scoping)
   * @param onProgress - optional callback receiving integer percent (0–100)
   */
  async uploadReturnEvidence(
    files: File[],
    orderId: string,
    onProgress?: (percent: number) => void,
  ): Promise<string[]> {
    try {
      return await uploadDirect(files, orderId, onProgress);
    } catch (err) {
      console.warn('[uploadReturnEvidence] direct upload failed, falling back to proxy', err);
      return uploadViaProxy(files, orderId, onProgress);
    }
  },
};

// ─── Private upload strategies (kept module-private to avoid leaking the API) ─

async function uploadDirect(
  files: File[],
  orderId: string,
  onProgress?: (percent: number) => void,
): Promise<string[]> {
  const { data: sig } = await apiClient.get<ApiSuccessResponse<CloudinarySignedParams>>(
    '/returns/upload-signature',
    { params: { orderId } },
  );

  // Average progress across all files for a single percentage indicator.
  const fileProgress = new Array(files.length).fill(0);
  const reportAggregate = () => {
    if (!onProgress) return;
    const avg = Math.round(fileProgress.reduce((a, b) => a + b, 0) / files.length);
    onProgress(avg);
  };

  return Promise.all(
    files.map((file, idx) =>
      uploadToCloudinary(file, sig.data, (pct) => {
        fileProgress[idx] = pct;
        reportAggregate();
      }),
    ),
  );
}

async function uploadViaProxy(
  files: File[],
  orderId: string,
  onProgress?: (percent: number) => void,
): Promise<string[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  formData.append('orderId', orderId);

  const hasVideo = files.some((f) => f.type.startsWith('video/'));
  const timeout = hasVideo ? 120_000 : 30_000;

  const { data } = await apiClient.post<{ success: boolean; data: string[] }>(
    '/returns/upload-evidence',
    formData,
    {
      timeout,
      onUploadProgress: onProgress
        ? (e) => {
            if (!e.total) return;
            onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
          }
        : undefined,
    },
  );
  return data.data;
}
