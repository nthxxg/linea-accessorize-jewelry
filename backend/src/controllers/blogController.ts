import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as blogService from '../services/blogService.js';
import { paginatedResponse } from '../utils/pagination.js';

// Public
export const listPublished = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await blogService.listPublished(req.query as Record<string, string>);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getBySlug = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const post = await blogService.getBySlug(req.params.slug);
    res.json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

// Admin
export const adminList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await blogService.adminList(req.query as Record<string, string>);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const post = await blogService.getById(req.params.id);
    res.json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const post = await blogService.create(userId, req.body);
    res.status(201).json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const post = await blogService.update(req.params.id, req.body);
    res.json({ success: true, data: post });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await blogService.remove(req.params.id);
    res.json({ success: true, message: 'Blog post đã bị xóa' });
  } catch (error) {
    next(error);
  }
};
