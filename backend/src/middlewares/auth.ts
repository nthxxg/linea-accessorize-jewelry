/**
 * Authentication Middleware (verifyToken)
 *
 * Protects routes that require a logged-in user.
 * Extracts the JWT from the Authorization header (Bearer <token>),
 * verifies it, and attaches the decoded user payload to req.user.
 *
 * Usage in routes (Phase 2+):
 *   router.get('/profile', verifyToken, profileController);
 *
 * FIX: This file was empty — populated with JWT verification logic
 */
import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import prisma from '../config/database.js'; // LQ-30

// LQ-30: a token is stale if its user is gone or it was issued (iat, seconds) before the last password change.
// floor() keeps a token signed in the same second as the change valid (PO rule 2).
const isStale = async (decoded: JwtPayload): Promise<boolean> => {
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: { passwordChangedAt: true },
  });
  if (!user) return true;
  const iat = (decoded as JwtPayload & { iat: number }).iat; // jsonwebtoken always sets iat
  return !!user.passwordChangedAt && iat < Math.floor(user.passwordChangedAt.getTime() / 1000);
};

/**
 * Optional auth — if a valid token is present, attach it to `req.user`; otherwise, proceed without it.
 * Used for endpoints that allow access to both guests and logged-in users (e.g., voucher validation).
 */
export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyAccessToken(token);
      // LQ-30: a stale token (issued before a password change) is treated as a guest
      if (!(await isStale(decoded))) req.user = decoded;
    }
  } catch {
    // Token invalid/expired (or DB error, LQ-30) — treat as guest, don't reject
  }
  next();
};

export const verifyToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  let decoded: JwtPayload;
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Yêu cầu xác thực — vui lòng đăng nhập');
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.split(' ')[1];
    decoded = verifyAccessToken(token);
  } catch (error) {
    return next(ApiError.unauthorized('Token xác thực không hợp lệ hoặc đã hết hạn'));
  }

  // LQ-30: reject tokens issued before the latest password change.
  // A DB error goes to next(err) (500) so a DB hiccup does not sign every user out.
  let stale: boolean;
  try {
    stale = await isStale(decoded);
  } catch (err) {
    return next(err);
  }
  if (stale) {
    return next(ApiError.unauthorized('Token xác thực không hợp lệ hoặc đã hết hạn'));
  }

  // Attach decoded user info to request object
  // (req.user is defined in types/express.d.ts)
  req.user = decoded;
  next();
};
