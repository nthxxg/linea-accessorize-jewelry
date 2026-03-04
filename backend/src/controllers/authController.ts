import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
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

// ─── Helpers ─────────────────────────────────────────────

const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

const serializeUser = (user: Record<string, any>) => {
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

/** POST /api/auth/signup — Renamed from register to match frontend route */
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, username, password, firstName, lastName, phone } = req.body;

    // Check uniqueness
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) throw ApiError.badRequest('Email already registered');

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) throw ApiError.badRequest('Username taken');

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: { email, username, passwordHash, firstName, lastName, phone },
    });

    const accessToken = await createTokens(user, res);

    res.status(201).json({
      success: true,
      data: { accessToken, user: serializeUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auth/signin — Renamed from login to match frontend route */
export const signin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = req.body;

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) throw ApiError.unauthorized('Invalid credentials');

    if (!user.isActive) throw ApiError.unauthorized('Account is deactivated');

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) throw ApiError.unauthorized('Invalid credentials');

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
    res.json({ success: true, message: 'Logged out' });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.user as JwtPayload;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) throw ApiError.unauthorized('User not found');

    res.json({ success: true, data: serializeUser(user) });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) throw ApiError.unauthorized('Refresh token required');

    // Verify JWT signature
    const decoded = verifyRefreshToken(token);

    // Check if token exists in DB (not revoked)
    const storedToken = await prisma.refreshToken.findUnique({ where: { token } });
    if (!storedToken) throw ApiError.unauthorized('Refresh token revoked');

    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      throw ApiError.unauthorized('Refresh token expired');
    }

    // Token rotation: delete old, create new
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.isActive) throw ApiError.unauthorized('User not found');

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
      const resetToken = jwt.sign(
        { userId: user.id, email: user.email },
        env.JWT_SECRET,
        { expiresIn: '15m' } as any,
      );
      console.log('Reset URL:', `http://localhost:8080/reset-password?token=${resetToken}`);
    }

    // Always return success (don't reveal if email exists)
    res.json({
      success: true,
      message: 'If the email exists, a reset link has been sent',
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = req.body;

    let decoded: { userId: string; email: string };
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string; email: string };
    } catch {
      throw ApiError.badRequest('Invalid or expired reset token');
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: decoded.userId },
      data: { passwordHash },
    });

    // Force re-login on all devices
    await prisma.refreshToken.deleteMany({ where: { userId: decoded.userId } });

    res.json({ success: true, message: 'Password has been reset' });
  } catch (error) {
    next(error);
  }
};
