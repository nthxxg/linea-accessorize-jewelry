import prisma from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { Prisma, NotificationType } from '@prisma/client';

export const createNotification = async (data: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
}) => {
  return prisma.notification.create({ data });
};

export const createBulkNotifications = async (
  userIds: string[],
  data: { type: NotificationType; title: string; message: string; linkUrl?: string },
) => {
  return prisma.notification.createMany({
    data: userIds.map((userId) => ({ userId, ...data })),
  });
};

export const getNotifications = async (
  userId: string,
  query: { page?: string; limit?: string; isRead?: string },
) => {
  const { page, limit, skip, take } = parsePagination(query);

  const where: Prisma.NotificationWhereInput = { userId };
  if (query.isRead !== undefined) {
    where.isRead = query.isRead === 'true';
  }

  const [data, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return { data, total, page, limit, unreadCount };
};

export const markAsRead = async (userId: string, notificationId: string) => {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!notification) throw ApiError.notFound('Không tìm thấy thông báo');

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
};

export const markAllAsRead = async (userId: string) => {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
};

export const deleteNotification = async (userId: string, notificationId: string) => {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!notification) throw ApiError.notFound('Không tìm thấy thông báo');

  return prisma.notification.delete({ where: { id: notificationId } });
};
