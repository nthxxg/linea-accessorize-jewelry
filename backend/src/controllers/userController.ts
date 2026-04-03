import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as userService from '../services/userService.js';
import { paginatedResponse } from '../utils/pagination.js';
import { uploadAvatar as uploadAvatarToCloudinary } from '../middlewares/upload.js';

// ─── Customer (me) ──────────────────────────────────────

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const user = await userService.updateProfile(userId, req.body);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const { currentPassword, newPassword } = req.body;
    await userService.changePassword(userId, currentPassword, newPassword);
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

export const uploadAvatar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const result = await uploadAvatarToCloudinary(req.file.buffer);
    const updatedUser = await userService.updateProfile(userId, {
      avatarUrl: result.secure_url,
      avatarId: result.public_id,
    });
    return res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    next(error);
  }
}

// ─── Admin ──────────────────────────────────────────────

export const adminCreate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await userService.adminCreateUser(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const adminUpdate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await userService.adminUpdateUser(req.params.id, req.body);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const adminDeactivate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await userService.adminDeactivateUser(req.params.id);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const adminGetById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await userService.getUserById(req.params.id);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const adminList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { data, total, page, limit } = await userService.listUsers(req.query as any);
    res.json(paginatedResponse(data, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getUserAnalytics = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await userService.getUserAnalytics(req.params.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
