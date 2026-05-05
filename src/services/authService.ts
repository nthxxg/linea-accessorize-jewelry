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
import axios from 'axios';
import apiClient from './apiClient';
import { env } from '@/config/env';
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
   * Register a new customer account.
   * Backend chỉ tạo account + gửi email xác minh, không trả về session token.
   * Session được tạo sau khi user verify email và đăng nhập qua /signin.
   */
  async register(payload: RegisterPayload): Promise<void> {
    await apiClient.post('/auth/signup', payload);
  },

  /**
   * Logout — clears refresh token cookie on the server
   */
  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  /**
   * Đổi access token mới bằng refresh token (HTTP-only cookie).
   * Dùng axios trực tiếp (không qua apiClient) để response interceptor
   * không tự kích hoạt vòng lặp refresh nếu chính endpoint này 401.
   */
  async refreshToken(): Promise<string> {
    const { data } = await axios.post<ApiSuccessResponse<{ accessToken: string }>>(
      `${env.API_URL}/api/auth/refresh-token`,
      {},
      { withCredentials: true },
    );
    return data.data.accessToken;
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

  /**
   * Resend verification email by email address (public — không cần đăng nhập)
   * Dùng khi access token đã hết hạn và user cần gửi lại link xác minh
   */
  async resendVerificationByEmail(email: string): Promise<void> {
    await apiClient.post('/auth/resend-verification-by-email', { email });
  },

};
