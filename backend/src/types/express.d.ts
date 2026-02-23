/**
 * Express Type Extensions
 *
 * Extends the Express Request interface to include our custom `user` property.
 * After the verifyToken middleware decodes the JWT, it attaches the user payload
 * to req.user so downstream handlers can access userId, email, and role.
 *
 * Without this declaration, TypeScript would error:
 *   "Property 'user' does not exist on type 'Request'"
 *
 * FIX: This file was empty — populated with Express Request augmentation
 */
import { JwtPayload } from '../utils/jwt.js';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
