import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { ErrorCode } from '../utils/errorCodes.js';
import { JwtPayload } from '../utils/jwt.js';
import { env } from '../config/env.js';
import * as authService from '../services/authService.js';
import { logAuthEvent, getRequestIp } from '../utils/authAudit.js';
import prisma from '../config/database.js';

const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

/** POST /api/auth/signup **/
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.signup(req.body);
    // Lookup new user for audit log (userId is needed for audit, but not returned to client).
    const user = await prisma.user.findUnique({
      where: { email: req.body.email },
      select: { id: true },
    }).catch(() => null);
    await logAuthEvent({
      userId: user?.id ?? null,
      action: 'SIGNUP',
      ipAddress: getRequestIp(req),
      details: { email: req.body.email, username: req.body.username },
    });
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
    await logAuthEvent({
      userId: user.id,
      action: 'SIGNIN_SUCCESS',
      ipAddress: getRequestIp(req),
    });
    res.json({ success: true, data: { accessToken, user } });
  } catch (error) {
    if (error instanceof ApiError) {
      // Look up the user to attach the userId to the audit (helps detect credential stuffing targeting the same account).
      const u = await prisma.user
        .findUnique({ where: { username: req.body.username }, select: { id: true } })
        .catch(() => null);
      const action = error.code === ErrorCode.EMAIL_NOT_VERIFIED
        ? 'SIGNIN_BLOCKED_UNVERIFIED'
        : 'SIGNIN_FAILED';
      await logAuthEvent({
        userId: u?.id ?? null,
        action,
        ipAddress: getRequestIp(req),
        details: { code: error.code, username: req.body.username },
      });
    }
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.logout(req.cookies.refreshToken);
    res.clearCookie('refreshToken', { path: '/' });
    // Attempt to log using the userId from the access token if the request contains an authentication header.
    const userId = (req.user as JwtPayload | undefined)?.userId ?? null;
    await logAuthEvent({
      userId,
      action: 'LOGOUT',
      ipAddress: getRequestIp(req),
    });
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
      // Cookie always gets cleared when token is invalid (revoked, expired, user deactivated...)
      res.clearCookie('refreshToken', { path: '/' });
      throw err;
    }

    res.cookie('refreshToken', tokens.refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS);
    res.json({ success: true, data: { accessToken: tokens.accessToken } });
  } catch (error) {
    // Make sure the cookie is cleared if an error occurs
    if (!res.headersSent) {
      res.clearCookie('refreshToken', { path: '/' });
    }
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.forgotPassword(req.body.email);
      // Audit log placed after the service call — always log, regardless of whether the email exists (a silent response
      // prevents enumeration, but the attempt must still be recorded for audit purposes).
    const u = await prisma.user
      .findUnique({ where: { email: req.body.email }, select: { id: true } })
      .catch(() => null);
    await logAuthEvent({
      userId: u?.id ?? null,
      action: 'FORGOT_PASSWORD',
      ipAddress: getRequestIp(req),
      details: { email: req.body.email },
    });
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
    await logAuthEvent({
      userId: null, // No userId, as it’s token-based — user information is not exposed via audit details.
      action: 'RESET_PASSWORD_SUCCESS',
      ipAddress: getRequestIp(req),
    });
    res.json({ success: true, message: 'Mật khẩu đã được đặt lại' });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.verifyEmail(req.body.token);
    await logAuthEvent({
      userId: null,
      action: 'VERIFY_EMAIL_SUCCESS',
      ipAddress: getRequestIp(req),
    });
    res.json({ success: true, message: 'Xác minh email thành công' });
  } catch (error) {
    if (error instanceof ApiError) {
      await logAuthEvent({
        userId: null,
        action: 'VERIFY_EMAIL_FAILED',
        ipAddress: getRequestIp(req),
        details: { message: error.message },
      });
    }
    next(error);
  }
};

export const resendVerification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;
    const sent = await authService.resendVerification(userId);
    await logAuthEvent({
      userId,
      action: 'RESEND_VERIFICATION',
      ipAddress: getRequestIp(req),
      details: { sent, authenticated: true },
    });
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
    const u = await prisma.user
      .findUnique({ where: { email: req.body.email }, select: { id: true } })
      .catch(() => null);
    await logAuthEvent({
      userId: u?.id ?? null,
      action: 'RESEND_VERIFICATION',
      ipAddress: getRequestIp(req),
      details: { email: req.body.email, authenticated: false },
    });
    res.json({
      success: true,
      message: 'Nếu email tồn tại và chưa được xác minh, chúng tôi đã gửi liên kết mới',
    });
  } catch (error) {
    next(error);
  }
};
