import { Request, Response, NextFunction } from 'express';
import * as systemSettingService from '../services/systemSettingService.js';

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await systemSettingService.getSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

export const getByKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const setting = await systemSettingService.getSetting(req.params.key);
    res.json({ success: true, data: setting });
  } catch (error) {
    next(error);
  }
};

export const upsert = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const setting = await systemSettingService.upsertSetting(req.params.key, req.body.value);
    res.json({ success: true, data: setting });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await systemSettingService.deleteSetting(req.params.key);
    res.json({ success: true, message: 'Setting đã được xóa' });
  } catch (error) {
    next(error);
  }
};
