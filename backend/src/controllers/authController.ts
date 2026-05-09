import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { JwtPayload } from '../utils/jwt.js';
import { env } from '../config/env.js';
import * as authService from '../services/authService.js';

const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
  path: '/',
};

/** POST /api/auth/signup **/
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.signup(req.body);
    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công! Vui lòng kiểm tra email để xác minh tài khoản.',
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auth/signin **/
export const signin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;
    const { accessToken, refreshToken, user } = await authService.signin(username, password);
    res.cookie('refreshToken', refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);
    res.json({ success: true, data: { accessToken, user } });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.logout(req.cookies.refreshToken);
    res.clearCookie('refreshToken', { path: '/' });
    res.json({ success: true, message: 'Đã đăng xuất' });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const user = await authService.getProfile(userId);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) throw ApiError.unauthorized('Yêu cầu refresh token');

    let tokens;
    try {
      tokens = await authService.rotateRefreshToken(token);
    } catch (err) {
      // Cookie luôn bị xoá khi token không hợp lệ (revoked, expired, user deactivated...)
      res.clearCookie('refreshToken', { path: '/' });
      throw err;
    }

    res.cookie('refreshToken', tokens.refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);
    res.json({ success: true, data: { accessToken: tokens.accessToken } });
  } catch (error) {
    // Đảm bảo cookie bị xoá dù lỗi xảy ra ở đâu (kể cả !token)
    if (!res.headersSent) {
      res.clearCookie('refreshToken', { path: '/' });
    }
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.forgotPassword(req.body.email);
    res.json({
      success: true,
      message: 'Nếu email tồn tại, liên kết đặt lại đã được gửi',
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = req.body;
    await authService.resetPassword(token, newPassword);
    res.json({ success: true, message: 'Mật khẩu đã được đặt lại' });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.verifyEmail(req.body.token);
    res.json({ success: true, message: 'Xác minh email thành công' });
  } catch (error) {
    next(error);
  }
};

export const resendVerification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const sent = await authService.resendVerification(userId);
    res.json({
      success: true,
      message: sent ? 'Đã gửi email xác minh' : 'Email đã được xác minh',
    });
  } catch (error) {
    next(error);
  }
};

export const resendVerificationByEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.resendVerificationByEmail(req.body.email);
    res.json({
      success: true,
      message: 'Nếu email tồn tại và chưa được xác minh, chúng tôi đã gửi liên kết mới',
    });
  } catch (error) {
    next(error);
  }
};
