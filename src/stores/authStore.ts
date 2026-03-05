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
  hydrate: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // ─── Initial State ──────────────────────────────────────
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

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
   * Register new account, then auto-login
   */
  register: async (payload: RegisterPayload) => {
    set({ isLoading: true });
    try {
      const { accessToken, user } = await authService.register(payload);
      localStorage.setItem('accessToken', accessToken);
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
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

    set({ isLoading: true });
    try {
      const user = await authService.getProfile();
      set({ user, isAuthenticated: true, isLoading: false, isInitialized: true });
    } catch {
      // Token invalid or expired (refresh also failed)
      localStorage.removeItem('accessToken');
      set({ user: null, isAuthenticated: false, isLoading: false, isInitialized: true });
    }
  },

  /**
   * Directly set user (used by interceptor on token refresh)
   */
  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
  },
}));
