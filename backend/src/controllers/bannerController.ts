import { Request, Response, NextFunction } from 'express';
import * as bannerService from '../services/bannerService.js';

export const getActive = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const banners = await bannerService.getActiveBanners();
    res.json({ success: true, data: banners });
  } catch (error) {
    next(error);
  }
};

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const banners = await bannerService.getAllBanners();
    res.json({ success: true, data: banners });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const banner = await bannerService.createBanner(req.body);
    res.status(201).json({ success: true, data: banner });
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const banner = await bannerService.updateBanner(req.params.id, req.body);
    res.json({ success: true, data: banner });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await bannerService.deleteBanner(req.params.id);
    res.json({ success: true, message: 'Banner đã bị xóa' });
  } catch (error) {
    next(error);
  }
};
