/**
 * Express Type Extensions
 *
 * Extends the Express Request interface to include our custom `user` property.
 * After the verifyToken middleware decodes the JWT, it attaches the user payload
 * to req.user so downstream handlers can access userId, email, and role.
 */
import { JwtPayload } from '../utils/jwt.js';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
