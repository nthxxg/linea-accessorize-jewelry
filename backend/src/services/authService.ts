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
import { ErrorCode } from '../utils/errorCodes.js';
import { generateSecureToken, hashToken } from '../utils/tokenGenerator.js';
import { sendEmail } from './emailService.js';
import { passwordResetEmail, emailVerificationEmail } from '../utils/emailTemplates.js';

// ─── Types ────────────────────────────────────────────────

export type SafeUser = Omit<User, 'passwordHash' | 'passwordChangedAt'>; // LQ-30: hide passwordChangedAt too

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
 * Generate an access token and a refresh token; store the refresh token in the database.
 * Return both tokens—the controller sets the cookies automatically (HTTP concern).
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
  const { passwordHash, passwordChangedAt, ...safeUser } = user; // LQ-30: never expose passwordChangedAt
  return safeUser;
};

// Mask email to display safely on the frontend (e.g., "t***g@gmail.com").
export const maskEmail = (email: string): string => {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] ?? ''}***@${domain}`;
  return `${local[0]}${'*'.repeat(Math.max(local.length - 2, 1))}${local[local.length - 1]}@${domain}`;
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

  // Auto-claim: Assign guest orders with the same email address to a new account
  prisma.order.updateMany({
    where: { guestEmail: email, userId: null },
    data: { userId: user.id, guestEmail: null },
  }).catch((err) => console.error('[Auth] Guest order claim failed:', err.message));

  const verifyToken = generateSecureToken();
  await prisma.emailVerificationToken.create({
    data: {
      tokenHash: hashToken(verifyToken),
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
  if (!user) {
    throw ApiError.unauthorized('Thông tin đăng nhập không chính xác', {
      code: ErrorCode.INVALID_CREDENTIALS,
    });
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Tài khoản đã bị vô hiệu hóa', {
      code: ErrorCode.ACCOUNT_DISABLED,
    });
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw ApiError.unauthorized('Thông tin đăng nhập không chính xác', {
      code: ErrorCode.INVALID_CREDENTIALS,
    });
  }

  if (!user.emailVerifiedAt) {
    const existingToken = await prisma.emailVerificationToken.findFirst({
      where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
    });
    if (!existingToken) {
      const newToken = generateSecureToken();
      await prisma.emailVerificationToken.create({
        data: {
          tokenHash: hashToken(newToken),
          userId: user.id,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      const template = emailVerificationEmail(newToken);
      sendEmail({ to: user.email, ...template }).catch(console.error);
    }
    throw ApiError.forbidden('Email chưa được xác minh. Vui lòng kiểm tra hộp thư của bạn.', {
      code: ErrorCode.EMAIL_NOT_VERIFIED,
      meta: {
        email: user.email,
        maskedEmail: maskEmail(user.email),
      },
    });
  }

  // Xoá tất cả refresh token cũ trước khi cấp session mới
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });

  const tokens = await issueTokens(user);

  // Auto-claim: Assign guest orders with the same email address to a new account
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
  // Verify the JWT signature first—if it is malformed, expired, or tampered with, throw an exception immediately
  let decoded: JwtPayload;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Refresh token không hợp lệ');
  }

  // Check if the token is in the database (has not been revoked)
  const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
  if (!storedToken) {
    throw ApiError.unauthorized('Refresh token đã bị thu hồi');
  }

  if (storedToken.expiresAt < new Date()) {
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    throw ApiError.unauthorized('Refresh token đã hết hạn');
  }

  // Token rotation: delete old tokens, issue new ones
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
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 phút
      },
    });

    const template = passwordResetEmail(token);
    sendEmail({ to: user.email, ...template }).catch((err) =>
      console.error('Failed to send reset email:', err),
    );
  }
  // Do not throw an exception if the email does not exist — avoid user enumeration
};

export const resetPassword = async (token: string, newPassword: string): Promise<void> => {
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
    throw ApiError.badRequest('Mã đặt lại không hợp lệ hoặc đã hết hạn');
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash, passwordChangedAt: new Date() }, // LQ-30: invalidate older access tokens
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
    // Force users to log in again on all devices after changing their password
    prisma.refreshToken.deleteMany({ where: { userId: resetToken.userId } }),
  ]);
};

export const verifyEmail = async (token: string): Promise<void> => {
  const verificationToken = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!verificationToken || verificationToken.expiresAt < new Date()) {
    throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
  }

  if (verificationToken.usedAt) {
    // Token has been used — check if the user has been verified (idempotent re-click)
    const user = await prisma.user.findUnique({
      where: { id: verificationToken.userId },
      select: { emailVerifiedAt: true },
    });
    if (user?.emailVerifiedAt) return; // It's already been verified; no further action is needed.
    throw ApiError.badRequest('Mã xác minh không hợp lệ hoặc đã hết hạn');
  }

  // Use an interactive transaction to:
  // 1. Avoid error P2034 with PgBouncer (1 dedicated connection)
  // 2. Re-read the token within the transaction to handle React StrictMode double-calls
  await prisma.$transaction(async (tx) => {
    const tokenInTx = await tx.emailVerificationToken.findUnique({
      where: { id: verificationToken.id },
      select: { usedAt: true },
    });

    // The second request arrives after the first request has been committed → skip it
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
 * Resend the verification email to the currently logged-in user (authentication required).
 * Return false if the email has already been verified (no need to send it).
 */
export const resendVerification = async (userId: string): Promise<boolean> => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('Không tìm thấy người dùng');

  if (user.emailVerifiedAt) return false;

  await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });

  const token = generateSecureToken();
  await prisma.emailVerificationToken.create({
    data: {
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const template = emailVerificationEmail(token);
  await sendEmail({ to: user.email, ...template });

  return true;
};

/**
 * Resend the verification email via email (public — no authentication required).
 * Always return silently to avoid user enumeration attacks.
 */
export const resendVerificationByEmail = async (email: string): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { email } });

  // Do not reveal: user does not exist, is disabled, or is already verified
  if (!user || !user.isActive || user.emailVerifiedAt) return;

  await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });

  const token = generateSecureToken();
  await prisma.emailVerificationToken.create({
    data: {
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const template = emailVerificationEmail(token);
  await sendEmail({ to: user.email, ...template });
};
