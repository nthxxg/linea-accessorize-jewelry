import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as voucherService from '../services/voucherService.js';
import { paginatedResponse } from '../utils/pagination.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const voucher = await voucherService.createVoucher(req.body);
    res.status(201).json({ success: true, data: voucher });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const voucher = await voucherService.updateVoucher(req.params.id, req.body);
    res.json({ success: true, data: voucher });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await voucherService.deleteVoucher(req.params.id);
    res.json({ success: true, message: 'Voucher đã được xóa' });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const voucher = await voucherService.getVoucherById(req.params.id);
    res.json({ success: true, data: voucher });
  } catch (error) {
    next(error);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await voucherService.listVouchers(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const listPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vouchers = await voucherService.listPublicVouchers();
    res.json({ success: true, data: vouchers });
  } catch (error) {
    next(error);
  }
};

export const validate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req.user as JwtPayload | undefined)?.userId ?? null;
    const result = await voucherService.validateVoucher(userId, req.body.code, req.body.subtotal);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
