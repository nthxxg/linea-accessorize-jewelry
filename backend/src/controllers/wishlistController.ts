import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as wishlistService from '../services/wishlistService.js';

export const getWishlist = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const items = await wishlistService.getWishlist(userId);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const add = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const item = await wishlistService.addToWishlist(userId, req.params.productId);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    await wishlistService.removeFromWishlist(userId, req.params.productId);
    res.json({ success: true, message: 'Đã xóa khỏi danh sách yêu thích' });
  } catch (error) {
    next(error);
  }
};
