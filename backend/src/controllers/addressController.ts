import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as addressService from '../services/addressService.js';

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const addresses = await addressService.listAddresses(userId);
    res.json({ success: true, data: addresses });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const address = await addressService.createAddress(userId, req.body);
    res.status(201).json({ success: true, data: address });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const address = await addressService.updateAddress(userId, req.params.id, req.body);
    res.json({ success: true, data: address });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    await addressService.deleteAddress(userId, req.params.id);
    res.json({ success: true, message: 'Address deleted' });
  } catch (error) {
    next(error);
  }
};

export const setDefault = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const address = await addressService.setDefaultAddress(userId, req.params.id);
    res.json({ success: true, data: address });
  } catch (error) {
    next(error);
  }
};
