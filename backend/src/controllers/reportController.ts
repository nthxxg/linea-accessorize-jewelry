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
    const range = req.query.range as string | undefined;
    let dateFrom = req.query.dateFrom as string | undefined;
    let dateTo = req.query.dateTo as string | undefined;

    // Parse range param (e.g., "7d", "30d", "90d") into dateFrom/dateTo
    if (range && !dateFrom) {
      const match = range.match(/^(\d+)d$/);
      if (match) {
        const days = parseInt(match[1], 10);
        const from = new Date();
        from.setDate(from.getDate() - days);
        dateFrom = from.toISOString().split('T')[0];
        dateTo = new Date().toISOString().split('T')[0];
      }
    }

    const data = await reportService.getRevenueByDay({ dateFrom, dateTo });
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

export const revenueComparison = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;
    const compare = req.query.compare === 'true' || req.query.compare === '1';

    const data = await reportService.getRevenueByDayWithComparison({ dateFrom, dateTo, compare });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const revenueByCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const dateFrom = req.query.dateFrom as string | undefined;
    const dateTo = req.query.dateTo as string | undefined;

    const data = await reportService.getRevenueByCategory({ dateFrom, dateTo });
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
    const today = new Date().toISOString().split('T')[0];

    if (format === 'xlsx') {
      const buffer = await reportService.exportToXlsx(data);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Content-Disposition', `attachment; filename="linea-report-${today}.xlsx"`);
      res.send(buffer);
    } else if (format === 'pdf') {
      const buffer = await reportService.exportToPdf(data);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="linea-report-${today}.pdf"`);
      res.send(buffer);
    } else {
      const csv = reportService.exportToCsv(data);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="linea-report-${today}.csv"`);
      res.send(csv);
    }
  } catch (error) {
    next(error);
  }
};
