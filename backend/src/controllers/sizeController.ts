import { Request, Response, NextFunction } from 'express';
import * as sizeService from '../services/sizeService.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const size = await sizeService.createSize(req.body);
    res.status(201).json({ success: true, data: size });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const size = await sizeService.updateSize(req.params.id, req.body);
    res.json({ success: true, data: size });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await sizeService.deleteSize(req.params.id);
    res.json({ success: true, message: 'Size deleted' });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const size = await sizeService.getSizeById(req.params.id);
    res.json({ success: true, data: size });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sizes = await sizeService.listSizes(req.query as any);
    res.json({ success: true, data: sizes });
  } catch (error) {
    next(error);
  }
};
