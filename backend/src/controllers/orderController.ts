import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as orderService from '../services/orderService.js';
import { paginatedResponse } from '../utils/pagination.js';

// ─── Customer ───────────────────────────────────────────

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.createOrder(userId, req.body);
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { data, total, page, limit } = await orderService.getMyOrders(userId, req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getMyOrderDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.getMyOrderDetail(userId, req.params.id);
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const cancelMyOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.cancelMyOrder(userId, req.params.id);
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// ─── Admin ──────────────────────────────────────────────

export const adminList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await orderService.adminListOrders(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const adminGetDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.adminGetOrderDetail(req.params.id);
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const adminUpdateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.adminUpdateOrderStatus(req.params.id, userId, req.body);
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

export const adminCancel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.adminCancelOrder(req.params.id, userId);
    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};
