import { Request, Response, NextFunction } from 'express';
import * as materialService from '../services/materialService.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const material = await materialService.createMaterial(req.body);
    res.status(201).json({ success: true, data: material });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const material = await materialService.updateMaterial(req.params.id, req.body);
    res.json({ success: true, data: material });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await materialService.deleteMaterial(req.params.id);
    res.json({ success: true, message: 'Material đã được xóa' });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const material = await materialService.getMaterialById(req.params.id);
    res.json({ success: true, data: material });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const materials = await materialService.listMaterials(req.query as any);
    res.json({ success: true, data: materials });
  } catch (error) {
    next(error);
  }
};

export const distinct = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const materials = await materialService.getDistinctMaterials();
    res.json({ success: true, data: materials });
  } catch (error) {
    next(error);
  }
};
