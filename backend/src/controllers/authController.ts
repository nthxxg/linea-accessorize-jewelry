import { Request, Response, NextFunction } from 'express';
import type { User } from '@prisma/client';
import prisma from '../config/database.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  JwtPayload,
} from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { generateSecureToken } from '../utils/tokenGenerator.js';
import { sendEmail } from '../services/emailService.js';
import { passwordResetEmail, emailVerificationEmail } from '../utils/emailTemplates.js';

// ─── Helpers ─────────────────────────────────────────────

const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

const serializeUser = (user: User) => {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
};

const createTokens = async (user: { id: string; email: string; role: string }, res: Response) => {
  const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshTokenValue = generateRefreshToken(payload);

  // Store refresh token in DB
  await prisma.refreshToken.create({
    data: {
      token: refreshTokenValue,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  res.cookie('refreshToken', refreshTokenValue, REFRESH_TOKEN_COOKIE_OPTIONS);
  return accessToken;
};

// ─── Controllers ─────────────────────────────────────────

/** POST /api/auth/signup **/
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, username, password, firstName, lastName, phone } = req.body;

    // Check uniqueness
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) throw ApiError.badRequest('Email đã được đăng ký');

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) throw ApiError.badRequest('Tên đăng nhập đã tồn tại');

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: { email, username, passwordHash, firstName, lastName, phone },
    });

    // Send verification email
    const verifyToken = generateSecureToken();
    await prisma.emailVerificationToken.create({
      data: {
        token: verifyToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });
    const template = emailVerificationEmail(verifyToken);
    sendEmail({ to: user.email, ...template }).catch((err) =>
      console.error('Failed to send verification email:', err),
    );

    const accessToken = await createTokens(user, res);

    res.status(201).json({
      success: true,
      data: { accessToken, user: serializeUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auth/signin **/
export const signin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) throw ApiError.unauthorized('Thông tin đăng nhập không chính xác');

    if (!user.isActive) throw ApiError.unauthorized('Tài khoản đã bị vô hiệu hóa');

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) throw ApiError.unauthorized('Thông tin đăng nhập không chính xác');

    // Enforce email verification
    if (!user.emailVerifiedAt) {
      // Resend verification email if no valid token exists
      const existingToken = await prisma.emailVerificationToken.findFirst({
        where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
      });
      if (!existingToken) {
        const newToken = generateSecureToken();
        await prisma.emailVerificationToken.create({
          data: {
            token: newToken,
            userId: user.id,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
        const template = emailVerificationEmail(newToken);
        sendEmail({ to: user.email, ...template }).catch(console.error);
      }
      throw ApiError.forbidden('Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn.');
    }

    // Clean up old refresh tokens
    await prisma.refreshToken.deleteMany({ where: { userId: user.id } });

    const accessToken = await createTokens(user, res);

    res.json({
      success: true,
      data: { accessToken, user: serializeUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      await prisma.refreshToken.deleteMany({ where: { token } });
    }
    res.clearCookie('refreshToken', { path: '/' });
    res.json({ success: true, message: 'Đã đăng xuất' });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) throw ApiError.unauthorized('Không tìm thấy người dùng');

    res.json({ success: true, data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) throw ApiError.unauthorized('Yêu cầu refresh token');

    // Verify JWT signature
    const decoded = verifyRefreshToken(token);

    // Check if token exists in DB (not revoked)
    const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
    if (!storedToken) throw ApiError.unauthorized('Refresh token đã bị thu hồi');

    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      throw ApiError.unauthorized('Refresh token đã hết hạn');
    }

    // Token rotation: delete old, create new
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.isActive) throw ApiError.unauthorized('Không tìm thấy người dùng');

    const accessToken = await createTokens(user, res);

    res.json({ success: true, data: { accessToken } });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // Delete existing reset tokens for this user
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

      const token = generateSecureToken();
      await prisma.passwordResetToken.create({
        data: {
          token,
          userId: user.id,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
        },
      });

      const template = passwordResetEmail(token);
      sendEmail({ to: user.email, ...template }).catch((err) =>
        console.error('Failed to send reset email:', err),
      );
    }

    // Always return success (don't reveal if email exists)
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

    const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
      throw ApiError.badRequest('Mã đặt lại không hợp lệ hoặc đã hết hạn');
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
      // Force re-login on all devices
      prisma.refreshToken.deleteMany({ where: { userId: resetToken.userId } }),
    ]);

    res.json({ success: true, message: 'Mật khẩu đã được đặt lại' });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.body;

    const verificationToken = await prisma.emailVerificationToken.findUnique({ where: { token } });

    if (!verificationToken || verificationToken.usedAt || verificationToken.expiresAt < new Date()) {
      throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: verificationToken.userId },
        data: { emailVerifiedAt: new Date() },
      }),
      prisma.emailVerificationToken.update({
        where: { id: verificationToken.id },
        data: { usedAt: new Date() },
      }),
    ]);

    res.json({ success: true, message: 'Xác minh email thành công' });
  } catch (error) {
    next(error);
  }
};

export const resendVerification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

    if (user.emailVerifiedAt) {
      return res.json({ success: true, message: 'Email đã được xác minh' });
    }

    // Delete old verification tokens
    await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });

    const token = generateSecureToken();
    await prisma.emailVerificationToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    const template = emailVerificationEmail(token);
    await sendEmail({ to: user.email, ...template });

    res.json({ success: true, message: 'Đã gửi email xác minh' });
  } catch (error) {
    next(error);
  }
};

