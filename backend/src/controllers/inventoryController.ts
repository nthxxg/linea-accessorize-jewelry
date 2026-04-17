import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as inventoryService from '../services/inventoryService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const createTransaction = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const transaction = await inventoryService.createTransaction(userId, req.body);
    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await inventoryService.getStockOverview(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const listTransactions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await inventoryService.listTransactions(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const lowStockAlerts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryService.getLowStockAlerts();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await inventoryService.getInventoryStats();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
