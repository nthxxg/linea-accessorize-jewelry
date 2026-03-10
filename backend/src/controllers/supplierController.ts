import { Request, Response, NextFunction } from 'express';
import * as supplierService from '../services/supplierService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const supplier = await supplierService.createSupplier(req.body);
    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const supplier = await supplierService.updateSupplier(req.params.id, req.body);
    res.json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await supplierService.deleteSupplier(req.params.id);
    res.json({ success: true, message: 'Supplier deleted' });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const supplier = await supplierService.getSupplierById(req.params.id);
    res.json({ success: true, data: supplier });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await supplierService.listSuppliers(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};
