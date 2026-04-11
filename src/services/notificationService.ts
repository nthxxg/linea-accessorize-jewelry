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

export interface Notification {
  id: string;
  type: string; // ORDER_STATUS, NEW_ORDER, LOW_STOCK, PROMOTION, SYSTEM
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  linkUrl?: string | null;
}

export interface NotificationsResponse {
  data: Notification[];
  unreadCount: number;
  total: number;
  page: number;
  limit: number;
}

export const notificationService = {
  async getNotifications(): Promise<NotificationsResponse> {
    const { data } = await apiClient.get('/notifications');
    return {
      data: data.data,
      unreadCount: data.unreadCount ?? 0,
      total: data.total ?? 0,
      page: data.page ?? 1,
      limit: data.limit ?? 20,
    };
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
