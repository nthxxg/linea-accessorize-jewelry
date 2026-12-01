import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as notificationService from '../services/notificationService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { data, total, page, limit, unreadCount } = await notificationService.getNotifications(
      userId,
      req.query as any,
    );
    res.json({ ...paginatedResponse(data, total, page, limit), unreadCount });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const notification = await notificationService.markAsRead(userId, req.params.id);
    res.json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    await notificationService.markAllAsRead(userId);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    await notificationService.deleteNotification(userId, req.params.id);
    res.json({ success: true, message: 'Notification đã được xóa' });
  } catch (error) {
    next(error);
  }
};
