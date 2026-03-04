import { Request, Response, NextFunction } from 'express';
import * as reportService from '../services/reportService.js';

export const dashboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const counts = await reportService.getDashboardCounts();
    res.json({ success: true, data: counts });
  } catch (error) {
    next(error);
  }
};

export const revenueByMonth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const months = parseInt(req.query.months as string, 10) || 12;
    const data = await reportService.getRevenueByMonth(months);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const ordersByStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportService.getOrdersByStatus();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const productsByStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportService.getProductsByStatus();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const productsByCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportService.getProductsByCategory();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const topSelling = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const data = await reportService.getTopSellingProducts(limit);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
