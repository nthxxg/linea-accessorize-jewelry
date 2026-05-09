/**
 * Authorization Middleware (role-based access control)
 *
 * Checks if the authenticated user has one of the required roles.
 * Must be used AFTER verifyToken middleware (which sets req.user).
 *
 * Usage in routes (Phase 2+):
 *   router.delete('/products/:id', verifyToken, authorize('ADMIN'), deleteProduct);
 *   router.put('/orders/:id/status', verifyToken, authorize('ADMIN', 'STAFF'), updateOrder);
 *
 * Role hierarchy from SYSTEM_ANALYSIS_EN.md:
 *   ADMIN  — Full system control
 *   STAFF  — Order processing, inventory management
 *   CUSTOMER — Online shopping only
 *
 * FIX: This file was empty — populated with role check logic
 */
import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError.js';

export const authorize = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    // req.user is set by verifyToken middleware
    if (!req.user) {
      return next(ApiError.unauthorized('Yêu cầu xác thực — vui lòng đăng nhập'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden('Bạn không có quyền truy cập tài nguyên này'));
    }

    next();
  };
};
