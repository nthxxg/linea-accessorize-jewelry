/**
 * Auth Service
 *
 * API calls for authentication: login, register, logout, refresh token.
 * Works with the authStore (Zustand) for state management.
 *
 * Endpoints (Phase 2 backend implementation):
 *   POST /api/auth/signin
 *   POST /api/auth/signup
 *   POST /api/auth/logout
 *   POST /api/auth/refresh-token
 *   POST /api/auth/forgot-password
 *   POST /api/auth/reset-password
 */
import apiClient from './apiClient';
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  User,
  ApiSuccessResponse,
} from '@/types/api.types';

export const authService = {
  /**
   * Login with username + password
   * Returns access token + user info
   * Refresh token is set as HTTP-only cookie by the backend
   */
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
      '/auth/signin',
      payload,
    );
    return data.data;
  },

  /**
   * Register a new customer account
   */
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthResponse>>(
      '/auth/signup',
      payload,
    );
    return data.data;
  },

  /**
   * Logout — clears refresh token cookie on the server
   */
  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  /**
   * Get current user profile using the access token
   */
  async getProfile(): Promise<User> {
    const { data } = await apiClient.get<ApiSuccessResponse<User>>('/auth/me');
    return data.data;
  },

  /**
   * Request a password reset email
   */
  async forgotPassword(email: string): Promise<void> {
    await apiClient.post('/auth/forgot-password', { email });
  },

  /**
   * Reset password with token from email
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/reset-password', { token, newPassword });
  },

  /**
   * Verify email with token from verification email
   */
  async verifyEmail(token: string): Promise<void> {
    await apiClient.post('/auth/verify-email', { token });
  },

  /**
   * Resend verification email (requires authentication)
   */
  async resendVerification(): Promise<void> {
    await apiClient.post('/auth/resend-verification');
  },

};
