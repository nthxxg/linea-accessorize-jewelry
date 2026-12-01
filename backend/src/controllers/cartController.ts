import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as cartService from '../services/cartService.js';

export const getCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const items = await cartService.getCart(userId);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const addToCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { productId, quantity, variantId } = req.body;
    const item = await cartService.addToCart(userId, productId, quantity, variantId);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const updateItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { variantId } = req.query;
    const item = await cartService.updateCartItem(
      userId,
      req.params.productId,
      req.body.quantity,
      variantId as string | undefined,
    );
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const removeItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { variantId } = req.query;
    await cartService.removeCartItem(userId, req.params.productId, variantId as string | undefined);
    res.json({ success: true, message: 'Sản phẩm đã được xóa khỏi giỏ hàng' });
  } catch (error) {
    next(error);
  }
};

export const clearCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    await cartService.clearCart(userId);
    res.json({ success: true, message: 'Giỏ hàng đã được làm trống' });
  } catch (error) {
    next(error);
  }
};
