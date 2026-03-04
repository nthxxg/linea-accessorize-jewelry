import { Request, Response, NextFunction } from 'express';
import * as brandService from '../services/brandService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await brandService.createBrand(req.body);
    res.status(201).json({ success: true, data: brand });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await brandService.updateBrand(req.params.id, req.body);
    res.json({ success: true, data: brand });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await brandService.deleteBrand(req.params.id);
    res.json({ success: true, message: 'Brand deleted' });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const brand = await brandService.getBrandById(req.params.id);
    res.json({ success: true, data: brand });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await brandService.listBrands(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};
