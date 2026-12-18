/**
 * Auth Store (Zustand)
 *
 * Global authentication state management.
 * Manages: user object, access token, loading state, auth actions.
 *
 * Token flow:
 *   - Access token → stored in localStorage + Zustand state
 *   - Refresh token → stored in HTTP-only cookie (managed by backend)
 *
 * On app startup:
 *   - Checks if accessToken exists in localStorage
 *   - If yes → calls /auth/me to validate and get user info
 *   - If no → user stays as guest
 *
 * Usage:
 *   const { user, isAuthenticated, login, logout } = useAuthStore();
 */
import { create } from 'zustand';
import { authService } from '@/services/authService';
import { isJwtExpired } from '@/lib/jwt';
import { useCartStore } from '@/stores/cartStore';
import type { User, LoginPayload, RegisterPayload } from '@/types/api.types';

interface AuthState {
  // State
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;  // true after initial hydration check

  // Actions
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
  hydrate: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // ─── Initial State ──────────────────────────────────────
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
  },
  // ─── Actions ────────────────────────────────────────────

  /**
   * Login with username + password
   * Stores access token in localStorage, user in state
   */
  login: async (payload: LoginPayload) => {
    set({ isLoading: true });
    try {
      const { accessToken, user } = await authService.login(payload);
      localStorage.setItem('accessToken', accessToken);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error; // Re-throw so the component can show error
    }
  },

  /**
   * Register new account — chỉ tạo account, KHÔNG tạo session.
   *
   * Session chỉ được tạo sau khi:
   * 1. User xác minh email (emailVerifiedAt được set trong DB)
   * 2. User đăng nhập thành công qua /signin
   *
   * Sau khi register, user ở trạng thái "guest" (isAuthenticated = false)
   * → GuestRoute cho phép truy cập /dang-nhap bình thường sau khi verify email.
   */
  register: async (payload: RegisterPayload) => {
    set({ isLoading: true });
    try {
      await authService.register(payload);
      set({ isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  /**
   * Clear session — dùng khi refresh token bị thu hồi hoặc session hoàn toàn invalid.
   *
   * Khác với logout():
   * - KHÔNG gọi backend (vì session đã hết hiệu lực, gọi sẽ fail)
   * - KHÔNG redirect — API layer không quyết định navigation.
   *   Component nhận rejected promise sẽ tự xử lý
   *   (checkout → hiện auth dialog, admin → redirect về login).
   */
  clearSession: () => {
    // Guests also reach here (apiClient 401 + failed refresh) — they keep their cart.
    const hadSession = get().isAuthenticated || !!localStorage.getItem('accessToken');
    localStorage.removeItem('accessToken');
    set({ user: null, isAuthenticated: false, isInitialized: true });
    // LQ-35: clear after auth=false so the server cart is kept
    if (hadSession) useCartStore.getState().clearCart();
  },

  /**
   * Logout — clears token + state, calls backend to clear cookie.
   *
   * State transition: isInitialized is reset to false during cleanup so that
   * GuestRoute renders null (a safe blank state) instead of racing between
   * <Navigate to="/" /> and <Outlet /> during the brief window where
   * isAuthenticated has flipped to false but navigation hasn't settled yet.
   * isInitialized is immediately restored to true so GuestRoute doesn't stay
   * blank — by that point the URL has already moved to the home page.
   */
  logout: async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore server errors during logout — still clear client state
    } finally {
      localStorage.removeItem('accessToken');
      // Reset isInitialized to false momentarily so GuestRoute renders null
      // instead of flashing sign-in content during the auth→guest transition.
      set({ user: null, isAuthenticated: false, isInitialized: false });
      // LQ-35: clear after auth=false so the server cart is kept
      useCartStore.getState().clearCart();
      // Restore isInitialized immediately so components can render correctly
      // at the home page (which the Navigation has already navigated to).
      set({ isInitialized: true });
    }
  },

  /**
   * Hydrate auth state on app startup
   * Checks if there's a valid access token and fetches user info
   */
  hydrate: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ isInitialized: true });
      return;
    }

    // Pre-check exp để tránh /auth/me chắc-chắn-401 với access token đã hết hạn.
    // Khi expired, đi qua /auth/refresh-token chủ động (path đúng) thay vì
    // dựa vào response interceptor reactive. Refresh-token flow trong session
    // (apiClient interceptor) không bị chạm.
    if (isJwtExpired(token)) {
      try {
        const newToken = await authService.refreshToken();
        localStorage.setItem('accessToken', newToken);
      } catch {
        // Cả refresh cookie cũng hết hạn → session truly invalid → guest.
        localStorage.removeItem('accessToken');
        set({ user: null, isAuthenticated: false, isInitialized: true });
        // LQ-35: clear after auth=false so the server cart is kept
        useCartStore.getState().clearCart();
        return;
      }
    }

    set({ isLoading: true });
    try {
      const user = await authService.getProfile();
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true });
    } catch {
      // Token invalid or expired (refresh also failed)
      localStorage.removeItem('accessToken');
      set({ user: null, isAuthenticated: false, isLoading: false, isInitialized: true });
      // LQ-35: clear after auth=false so the server cart is kept
      useCartStore.getState().clearCart();
    }
  },

}));
