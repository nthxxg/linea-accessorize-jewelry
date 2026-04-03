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
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;
    const data = await reportService.getRevenueByMonth({ months, dateFrom, dateTo });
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

export const customerAnalytics = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const data = await reportService.getCustomerAnalytics(limit);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const exportReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const format = (req.query.format as string) || 'csv';
    const sections = ((req.query.sections as string) || 'revenue,orders').split(',');
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;

    const data = await reportService.getExportData({ sections, dateFrom, dateTo });

    if (format === 'csv') {
      const csv = reportService.exportToCsv(data);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="linea-report-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } else {
      // For xlsx and pdf, fall back to CSV for now (can add libraries later)
      const csv = reportService.exportToCsv(data);
      const ext = format === 'xlsx' ? 'xlsx' : 'pdf';
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="linea-report-${new Date().toISOString().split('T')[0]}.${ext}"`);
      res.send(csv);
    }
  } catch (error) {
    next(error);
  }
};
