import apiClient from './apiClient';
import type { User, ApiSuccessResponse } from '@/types/api.types';

export const userService = {
  async updateProfile(payload: {
    firstName: string;
    lastName: string;
    phone?: string;
  }): Promise<User> {
    const { data } = await apiClient.put<ApiSuccessResponse<User>>(
      '/users/me',
      payload,
    );
    return data.data;
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    await apiClient.put('/users/me/password', {
      currentPassword,
      newPassword,
    });
  },
};
