/**
 * Axios API Client
 *
 * Central HTTP client for all backend communication.
 * Features:
 *   - Base URL from environment config
 *   - Preemptive access-token refresh when JWT is near expiry (<60s),
 *     so long-running uploads don't fail mid-flight with 401.
 *   - Auto-attaches JWT access token to every request
 *   - 401 interceptor: reactive refresh fallback + single retry
 *   - Typed error handling, including a custom `isTimeout` flag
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
  timeout: 15_000,                // 15s default; long uploads override per-request
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,          // Send cookies (for refresh tokens)
});

// ─── JWT helpers ────────────────────────────────────────────
/**
 * Decode the `exp` claim from a JWT without verifying signature.
 * Returns Unix epoch seconds, or `null` if the token is malformed.
 *
 * Safe-by-design: any decoding error returns null so callers fall back to
 * the reactive 401 path instead of treating a junk token as valid.
 */
function decodeJwtExp(token: string): number | null {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;
    // base64url → base64
    const b64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = atob(padded);
    const payload = JSON.parse(json);
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

// ─── Shared refresh promise (deduplicates concurrent refreshes) ─
// When multiple requests notice an expiring token at once, they all await
// the same in-flight refresh instead of triggering N parallel refresh calls.
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const { data } = await axios.post(
        `${env.API_URL}/api/auth/refresh-token`,
        {},
        { withCredentials: true },
      );
      const newToken: string = data.data.accessToken;
      localStorage.setItem('accessToken', newToken);
      return newToken;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

// ─── Request Interceptor: Preemptive refresh + attach token ─────
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = localStorage.getItem('accessToken');

    // Preemptive refresh: if token is about to expire (<60s), refresh before
    // sending the request. This avoids the 401 → refresh → retry cycle that
    // wastes the timeout budget on long uploads (video evidence, etc).
    if (token) {
      const exp = decodeJwtExp(token);
      if (exp !== null) {
        const now = Math.floor(Date.now() / 1000);
        if (exp - now < 60) {
          try {
            token = await refreshAccessToken();
          } catch {
            // Refresh failed — let the original request proceed; the response
            // interceptor will surface the eventual auth error to the caller.
          }
        }
      }
    }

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

// ─── Response Interceptor: Reactive 401 fallback + error classification ──
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    // Tag timeout/network errors so callers can show a specific message
    // (e.g. "upload took too long") instead of a generic failure toast.
    if (
      error.code === 'ECONNABORTED' ||
      (typeof error.message === 'string' && error.message.toLowerCase().includes('timeout'))
    ) {
      (error as AxiosError & { isTimeout?: boolean }).isTimeout = true;
    }

    // Reactive refresh: on 401, try a single refresh + retry. Preemptive
    // refresh handles most cases, but this catches edge cases (clock skew,
    // server-side token invalidation, race conditions).
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;
      try {
        const newToken = await refreshAccessToken();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Refresh failed → session invalid. Clear state, let component decide
        // what to do (checkout shows auth dialog, admin redirects to login).
        // Only toast when the user actually had a session — guests shouldn't
        // see "phiên đã hết hạn" if they were never logged in.
        const hadSession = !!localStorage.getItem('accessToken');
        useAuthStore.getState().clearSession();
        if (hadSession) {
          toast.info('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
        return Promise.reject(refreshError);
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
  code?: string;
  meta?: Record<string, unknown>;
}

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if ((error as AxiosError & { isTimeout?: boolean }).isTimeout) {
      return 'Tải lên quá lâu, vui lòng kiểm tra kết nối mạng và thử lại';
    }
    const data = error.response?.data as ApiErrorResponse | undefined;
    return data?.message || error.message || 'Đã xảy ra lỗi không mong muốn';
  }
  if (error instanceof Error) return error.message;
  return 'Đã xảy ra lỗi không mong muốn';
}

// Đọc structured error code do backend trả ra (vd: 'EMAIL_NOT_VERIFIED'). Frontend dùng để
// phân biệt từng case mà không phải parse message text.
export function getErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as ApiErrorResponse | undefined)?.code;
  }
  return undefined;
}

export function getErrorMeta<T = Record<string, unknown>>(error: unknown): T | undefined {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as ApiErrorResponse | undefined)?.meta as T | undefined;
  }
  return undefined;
}
