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
import { verifyAccessToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Optional auth — if a valid token is present, attach it to `req.user`; otherwise, proceed without it.
 * Used for endpoints that allow access to both guests and logged-in users (e.g., voucher validation).
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      req.user = verifyAccessToken(token);
    }
  } catch {
    // Token invalid/expired — treat as guest, don't reject
  }
  next();
};

export const verifyToken = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Yêu cầu xác thực — vui lòng đăng nhập');
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // Attach decoded user info to request object
    // (req.user is defined in types/express.d.ts)
    req.user = decoded;
    next();
  } catch (error) {
    next(ApiError.unauthorized('Token xác thực không hợp lệ hoặc đã hết hạn'));
  }
};
