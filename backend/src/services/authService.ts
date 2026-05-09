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
import { generateSecureToken } from '../utils/tokenGenerator.js';
import { sendEmail } from './emailService.js';
import { passwordResetEmail, emailVerificationEmail } from '../utils/emailTemplates.js';

// ─── Types ────────────────────────────────────────────────

export type SafeUser = Omit<User, 'passwordHash'>;

export interface SignupInput {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// ─── Private helpers ──────────────────────────────────────

/**
 * Tạo access token + refresh token, lưu refresh vào DB.
 * Trả về cả 2 token — controller tự set cookie (HTTP concern).
 */
const issueTokens = async (user: { id: string; email: string; role: string }): Promise<TokenPair> => {
  const payload: JwtPayload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken };
};

export const serializeUser = (user: User): SafeUser => {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
};

// ─── Service functions ────────────────────────────────────

export const signup = async (data: SignupInput): Promise<void> => {
  const { email, username, password, firstName, lastName, phone } = data;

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

  const verifyToken = generateSecureToken();
  await prisma.emailVerificationToken.create({
    data: {
      token: verifyToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const template = emailVerificationEmail(verifyToken);
  sendEmail({ to: user.email, ...template }).catch((err) =>
    console.error('Failed to send verification email:', err),
  );
};

export const signin = async (
  username: string,
  password: string,
): Promise<TokenPair & { user: SafeUser }> => {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw ApiError.unauthorized('Thông tin đăng nhập không chính xác');

  if (!user.isActive) throw ApiError.unauthorized('Tài khoản đã bị vô hiệu hóa');

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) throw ApiError.unauthorized('Thông tin đăng nhập không chính xác');

  if (!user.emailVerifiedAt) {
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

  // Xoá tất cả refresh token cũ trước khi cấp session mới
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });

  const tokens = await issueTokens(user);

  // Auto-claim: gắn guest orders có cùng email vào tài khoản khi đăng nhập
  prisma.order.updateMany({
    where: { guestEmail: user.email, userId: null },
    data: { userId: user.id, guestEmail: null },
  }).catch((err) => console.error('[Auth] Guest order claim on signin failed:', err.message));

  return { ...tokens, user: serializeUser(user) };
};

export const logout = async (token: string | undefined): Promise<void> => {
  if (token) {
    await prisma.refreshToken.deleteMany({ where: { token } });
  }
};

export const getProfile = async (userId: string): Promise<SafeUser> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) throw ApiError.unauthorized('Không tìm thấy người dùng');
  return serializeUser(user);
};

export const rotateRefreshToken = async (token: string): Promise<TokenPair> => {
  // Verify JWT signature trước — nếu malformed/expired/tampered, throw ngay
  let decoded: JwtPayload;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Refresh token không hợp lệ');
  }

  // Kiểm tra token có trong DB không (chưa bị thu hồi)
  const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
  if (!storedToken) {
    throw ApiError.unauthorized('Refresh token đã bị thu hồi');
  }

  if (storedToken.expiresAt < new Date()) {
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    throw ApiError.unauthorized('Refresh token đã hết hạn');
  }

  // Token rotation: xoá cũ, cấp mới
  await prisma.refreshToken.delete({ where: { id: storedToken.id } });

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Không tìm thấy người dùng');
  }

  return issueTokens(user);
};

export const forgotPassword = async (email: string): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    const token = generateSecureToken();
    await prisma.passwordResetToken.create({
      data: {
        token,
        userId: user.id,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 phút
      },
    });

    const template = passwordResetEmail(token);
    sendEmail({ to: user.email, ...template }).catch((err) =>
      console.error('Failed to send reset email:', err),
    );
  }
  // Không throw nếu email không tồn tại — tránh user enumeration
};

export const resetPassword = async (token: string, newPassword: string): Promise<void> => {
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
    // Buộc re-login trên tất cả thiết bị sau khi đổi mật khẩu
    prisma.refreshToken.deleteMany({ where: { userId: resetToken.userId } }),
  ]);
};

export const verifyEmail = async (token: string): Promise<void> => {
  const verificationToken = await prisma.emailVerificationToken.findUnique({ where: { token } });

  if (!verificationToken || verificationToken.expiresAt < new Date()) {
    throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
  }

  if (verificationToken.usedAt) {
    // Token đã được dùng — kiểm tra user đã verified chưa (idempotent re-click)
    const user = await prisma.user.findUnique({
      where: { id: verificationToken.userId },
      select: { emailVerifiedAt: true },
    });
    if (user?.emailVerifiedAt) return; // Đã xác minh rồi, không làm gì thêm
    throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
  }

  // Dùng interactive transaction để:
  // 1. Tránh lỗi P2034 với PgBouncer (1 dedicated connection)
  // 2. Re-read token bên trong transaction để xử lý React StrictMode double-call
  await prisma.$transaction(async (tx) => {
    const tokenInTx = await tx.emailVerificationToken.findUnique({
      where: { id: verificationToken.id },
      select: { usedAt: true },
    });

    // Request thứ 2 đến sau khi request thứ 1 đã commit → bỏ qua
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
};

/**
 * Gửi lại email xác minh cho user đang đăng nhập (cần auth).
 * Trả về false nếu email đã được xác minh (không cần gửi).
 */
export const resendVerification = async (userId: string): Promise<boolean> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

  if (user.emailVerifiedAt) return false;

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

  return true;
};

/**
 * Gửi lại email xác minh qua email (public — không cần auth).
 * Luôn silent return để tránh user enumeration attack.
 */
export const resendVerificationByEmail = async (email: string): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { email } });

  // Không tiết lộ: user không tồn tại, bị vô hiệu hóa, hoặc đã xác minh
  if (!user || !user.isActive || user.emailVerifiedAt) return;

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
};
