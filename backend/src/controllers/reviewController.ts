import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as reviewService from '../services/reviewService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const review = await reviewService.createReview(userId, req.body);
    res.status(201).json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const review = await reviewService.updateReview(userId, req.params.id, req.body);
    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, role } = req.user as JwtPayload;
    await reviewService.deleteReview(userId, req.params.id, role);
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    next(error);
  }
};

export const getProductReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit, summary } = await reviewService.getProductReviews(
      req.params.productId,
      req.query as any,
    );
    res.json({ ...paginatedResponse(data, total, page, limit), summary });
  } catch (error) {
    next(error);
  }
};

export const adminList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await reviewService.adminListReviews(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const report = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const review = await reviewService.reportReview(req.params.id, req.body);
    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

export const dismissReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const review = await reviewService.dismissReport(req.params.id);
    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};
