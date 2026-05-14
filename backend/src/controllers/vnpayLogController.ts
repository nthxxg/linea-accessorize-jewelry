import { Request, Response, NextFunction } from 'express';
import * as vnpayLogService from '../services/vnpayLogService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await vnpayLogService.listVNPayLogs(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};
