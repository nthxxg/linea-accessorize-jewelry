/**
 * Notification Service
 *
 * Endpoints:
 *   GET    /api/notifications           - List user's notifications
 *   PUT    /api/notifications/:id/read  - Mark notification as read
 *   PUT    /api/notifications/read-all  - Mark all notifications as read
 *   DELETE /api/notifications/:id       - Delete notification
 */
import apiClient from './apiClient';
import type { ApiSuccessResponse } from '@/types/api.types';

export interface Notification {
  id: string;
  type: 'order' | 'promotion' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  linkTo?: string | null;
}

export const notificationService = {
  async getNotifications(): Promise<Notification[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Notification[]>>('/notifications');
    return data.data;
  },

  async markAsRead(id: string): Promise<void> {
    await apiClient.put(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.put('/notifications/read-all');
  },

  async deleteNotification(id: string): Promise<void> {
    await apiClient.delete(`/notifications/${id}`);
  },
};
