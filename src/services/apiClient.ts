/**
 * Axios API Client
 *
 * Central HTTP client for all backend communication.
 * Features:
 *   - Base URL from environment config
 *   - Auto-attaches JWT access token to every request
 *   - 401 interceptor: auto-refresh token on expiry, then retry
 *   - Typed error handling
 *
 * Usage:
 *   import apiClient from '@/services/apiClient';
 *   const { data } = await apiClient.get('/products');
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { useAuthStore } from '@/stores/authStore';
import { toast } from 'sonner';

// ─── Create Axios Instance ──────────────────────────────────
const apiClient = axios.create({
  baseURL: `${env.API_URL}/api`,
  timeout: 15_000,                // 15s timeout
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,          // Send cookies (for refresh tokens)
});

// ─── Request Interceptor: Attach Access Token ───────────────
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response Interceptor: Handle 401 (Token Expired) ───────
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: AxiosError) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else if (token) resolve(token);
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Only attempt refresh on 401, and only once per request
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Another request is already refreshing — queue this one
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
              }
              resolve(apiClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to get a new access token using the refresh token (in cookie)
        const { data } = await axios.post(`${env.API_URL}/api/auth/refresh-token`, {}, {
          withCredentials: true,
        });

        const newToken = data.data.accessToken;
        localStorage.setItem('accessToken', newToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }

        processQueue(null, newToken);
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as AxiosError, null);

        // Refresh failed → session invalid.
        // Chỉ clear state, KHÔNG redirect.
        // Component nhận rejected promise sẽ tự quyết định
        // (checkout → hiện auth dialog, admin → redirect về login).
        // Chỉ hiện toast khi user thật sự đã đăng nhập trước đó (có token).
        // Guest không có token → interceptor sẽ không chạy đến đây,
        // nhưng phòng trường hợp edge case.
        const hadSession = !!localStorage.getItem('accessToken');
        useAuthStore.getState().clearSession();
        if (hadSession) {
          toast.info('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;

// ─── Typed Error Helper ─────────────────────────────────────
export interface ApiErrorResponse {
  success: false;
  message: string;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorResponse | undefined;
    return data?.message || error.message || 'Đã xảy ra lỗi không mong muốn';
  }
  if (error instanceof Error) return error.message;
  return 'Đã xảy ra lỗi không mong muốn';
}
