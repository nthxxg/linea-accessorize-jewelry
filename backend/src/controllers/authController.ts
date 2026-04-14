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

    // Auto-claim: gắn guest orders có cùng email vào tài khoản mới
    prisma.order.updateMany({
      where: { guestEmail: email, userId: null },
      data: { userId: user.id, guestEmail: null },
    }).catch((err) => console.error('[Auth] Guest order claim failed:', err.message));

    // Gửi email xác minh — user chưa verified không được cấp session
    const verifyToken = generateSecureToken();
    await prisma.emailVerificationToken.create({
      data: {
        token: verifyToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 giờ
      },
    });
    const template = emailVerificationEmail(verifyToken);
    sendEmail({ to: user.email, ...template }).catch((err) =>
      console.error('Failed to send verification email:', err),
    );

    // Không tạo session (accessToken/refreshToken) cho unverified user.
    // Session chỉ được tạo sau khi user xác minh email và đăng nhập qua /signin.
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

    // Verify JWT signature — nếu token bị malformed/expired/tampered, xóa cookie và trả 401
    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      res.clearCookie('refreshToken', { path: '/' });
      throw ApiError.unauthorized('Refresh token không hợp lệ');
    }

    // Check if token exists in DB (not revoked)
    const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
    if (!storedToken) {
      // Cookie cũ trỏ tới token không còn trong DB (user bị xóa, đã logout ở thiết bị khác, v.v.)
      // Xóa cookie để browser không gửi lại token vô hiệu lực này nữa.
      res.clearCookie('refreshToken', { path: '/' });
      throw ApiError.unauthorized('Refresh token đã bị thu hồi');
    }

    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      res.clearCookie('refreshToken', { path: '/' });
      throw ApiError.unauthorized('Refresh token đã hết hạn');
    }

    // Token rotation: delete old, create new
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.isActive) {
      // User bị xóa hoặc vô hiệu hóa sau khi token được cấp
      res.clearCookie('refreshToken', { path: '/' });
      throw ApiError.unauthorized('Không tìm thấy người dùng');
    }

    const accessToken = await createTokens(user, res);

    res.json({ success: true, data: { accessToken } });
  } catch (error) {
    // Đảm bảo cookie luôn được xóa khi refresh thất bại, dù vì lý do gì.
    // Nếu cookie đã được xóa bên trên (ví dụ JWT malformed, token not found),
    // clearCookie gọi thêm lần nữa vô hại — chỉ set lại cùng header.
    if (!res.headersSent) {
      res.clearCookie('refreshToken', { path: '/' });
    }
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

    if (!verificationToken || verificationToken.expiresAt < new Date()) {
      throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
    }

    // Edge case: token đã được dùng trước đó → kiểm tra xem user đã verified chưa
    // Trường hợp này xảy ra khi user click link lần 2 sau khi đã xác minh thành công
    if (verificationToken.usedAt) {
      const user = await prisma.user.findUnique({
        where: { id: verificationToken.userId },
        select: { emailVerifiedAt: true },
      });
      if (user?.emailVerifiedAt) {
        // Email đã được xác minh → trả success (idempotent re-click)
        return res.json({ success: true, message: 'Email đã được xác minh thành công' });
      }
      throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
    }

    // Dùng interactive transaction (callback style) để:
    // 1. Sử dụng 1 dedicated connection, tránh lỗi P2034 với PgBouncer
    // 2. Re-read token bên trong transaction để xử lý 2 request đồng thời (React StrictMode)
    await prisma.$transaction(async (tx) => {
      const tokenInTx = await tx.emailVerificationToken.findUnique({
        where: { id: verificationToken.id },
        select: { usedAt: true },
      });

      // Nếu request thứ 2 (từ React StrictMode) đến khi request thứ 1 đã commit → bỏ qua
      if (!tokenInTx || tokenInTx.usedAt) return;

      await tx.user.update({
        where: { id: verificationToken.userId },
        data: { emailVerifiedAt: new Date() },
      });

      await tx.emailVerificationToken.update({
        where: { id: verificationToken.id },
        data: { usedAt: new Date() },
      });
    });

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

    // Xóa token cũ, tạo token mới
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

/**
 * POST /api/auth/resend-verification-by-email (public — không cần đăng nhập)
 *
 * Dùng cho trường hợp user chưa xác minh email nhưng access token đã hết hạn
 * (không thể dùng /resend-verification vì cần auth).
 *
 * Luôn trả success để tránh user enumeration attack —
 * attacker không biết được email nào tồn tại trong hệ thống.
 */
export const resendVerificationByEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const SUCCESS_MSG = 'Nếu email tồn tại và chưa được xác minh, chúng tôi đã gửi liên kết mới';

    const user = await prisma.user.findUnique({ where: { email } });

    // Không tiết lộ thông tin: luôn trả success nếu user không tồn tại, đã bị vô hiệu hóa,
    // hoặc đã xác minh (không cần gửi thêm)
    if (!user || !user.isActive || user.emailVerifiedAt) {
      return res.json({ success: true, message: SUCCESS_MSG });
    }

    // Xóa token cũ, tạo token mới
    await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });

    const token = generateSecureToken();
    await prisma.emailVerificationToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const template = emailVerificationEmail(token);
    await sendEmail({ to: user.email, ...template });

    res.json({ success: true, message: SUCCESS_MSG });
  } catch (error) {
    next(error);
  }
};

