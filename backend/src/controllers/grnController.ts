import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as grnService from '../services/grnService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const grn = await grnService.createGrn(userId, req.body);
    res.status(201).json({ success: true, data: grn });
  } catch (error) {
    next(error);
  }
};

export const confirm = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const grn = await grnService.confirmGrn(req.params.id, userId);
    res.json({ success: true, data: grn });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await grnService.listGrns(req.query as Record<string, string>);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const grn = await grnService.getGrnDetail(req.params.id);
    res.json({ success: true, data: grn });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const grn = await grnService.updateGrn(req.params.id, userId, req.body);
    res.json({ success: true, data: grn });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, role } = req.user as JwtPayload;
    await grnService.deleteGrn(req.params.id, userId, role as 'ADMIN' | 'STAFF');
    res.json({ success: true, message: 'GRN deleted' });
  } catch (error) {
    next(error);
  }
};

export const bulkImport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { supplierId, rows } = req.body;
    const result = await grnService.bulkImport(userId, supplierId, rows);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
