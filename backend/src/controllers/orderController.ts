import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as orderService from '../services/orderService.js';
import { paginatedResponse } from '../utils/pagination.js';

// ─── Serializer ─────────────────────────────────────────
// Maps Prisma Order shape → frontend Order shape

const serializeOrder = (order: Record<string, any>) => {
  const { status, payment, subtotal, totalAmount, discountAmount, shippingFee, items, ...rest } = order;
  return {
    ...rest,
    orderStatus: status,
    paymentMethod: payment?.method ?? null,
    paymentStatus: payment?.status ?? null,
    totalAmount: Number(totalAmount ?? subtotal ?? 0),
    discountAmount: Number(discountAmount ?? 0),
    shippingFee: Number(shippingFee ?? 0),
    finalAmount: Number(totalAmount ?? subtotal ?? 0),
    items: items?.map((item: Record<string, any>) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
    })) ?? [],
  };
};

// ─── Customer ───────────────────────────────────────────

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req.user as JwtPayload | undefined)?.userId ?? null;
    const order = await orderService.createOrder(userId, req.body);
    res.status(201).json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};

export const getMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { data, total, page, limit } = await orderService.getMyOrders(userId, req.query as any);
    res.json(paginatedResponse(data.map(serializeOrder), total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getMyOrderDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.getMyOrderDetail(userId, req.params.id);
    res.json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};

export const cancelMyOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const reason = (req.body?.reason ?? '').toString();
    const order = await orderService.cancelMyOrder(userId, req.params.id, reason);
    res.json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};

// ─── Admin ──────────────────────────────────────────────

export const adminList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await orderService.adminListOrders(req.query as any);
    res.json(paginatedResponse(data.map(serializeOrder), total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const adminGetDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const order = await orderService.adminGetOrderDetail(req.params.id);
    res.json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};

export const adminUpdateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const order = await orderService.adminUpdateOrderStatus(req.params.id, userId, req.body);
    res.json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};

export const adminCancel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const reason: string | undefined = req.body?.reason;
    const order = await orderService.adminCancelOrder(req.params.id, userId, reason);
    res.json({ success: true, data: serializeOrder(order) });
  } catch (error) {
    next(error);
  }
};
