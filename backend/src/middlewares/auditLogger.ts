/**
 * Audit Logger Middleware
 *
 * Automatically logs POST/PUT/PATCH/DELETE requests on admin/staff routes
 * to the AuditLog table. Runs after the response is sent (res.on('finish'))
 * so it does not slow down request handling.
 *
 * Strips sensitive fields (password, token, secret) from logged details.
 */
import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database.js';

/** Fields that should never appear in audit log details */
const SENSITIVE_FIELDS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'token',
  'refreshToken',
  'accessToken',
  'secret',
  'apiKey',
  'apiSecret',
  'creditCard',
  'cardNumber',
  'cvv',
]);

/** Map HTTP methods to action prefixes */
const METHOD_ACTION_MAP: Record<string, string> = {
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};

/**
 * Infer entity name from the request path.
 * e.g., /api/products/123 → "Product", /api/orders/abc/status → "Order"
 */
function inferEntity(path: string): string | null {
  // Remove /api/ prefix and split
  const cleaned = path.replace(/^\/api\//, '');
  const segment = cleaned.split('/')[0];
  if (!segment) return null;

  // Map route segments to entity names
  const entityMap: Record<string, string> = {
    products: 'Product',
    categories: 'Category',
    orders: 'Order',
    users: 'User',
    vouchers: 'Voucher',
    inventory: 'Inventory',
    suppliers: 'Supplier',
    banners: 'Banner',
    settings: 'SystemSetting',
    reviews: 'Review',
    notifications: 'Notification',
    cart: 'Cart',
    wishlist: 'Wishlist',
    payments: 'Payment',
    'email-templates': 'EmailTemplate',
    returns: 'Return',
    shipping: 'Shipping',
  };

  return entityMap[segment] || segment.charAt(0).toUpperCase() + segment.slice(1).replace(/s$/, '');
}

/**
 * Infer a specific action from the method + path.
 * e.g., PUT /api/orders/:id/status → "UPDATE_ORDER_STATUS"
 *        PATCH /api/products/bulk-status → "BULK_UPDATE_PRODUCT_STATUS"
 */
function inferAction(method: string, path: string): string {
  const prefix = METHOD_ACTION_MAP[method] || method;
  const entity = inferEntity(path) || 'UNKNOWN';
  const entityUpper = entity.toUpperCase();

  // Check for sub-actions in the path
  const cleaned = path.replace(/^\/api\//, '');
  const segments = cleaned.split('/');

  // Look for action-like segments after the entity (skip IDs)
  const actionSegments = segments.slice(1).filter(
    (s) => s && !s.match(/^[a-zA-Z0-9_-]{10,}$/) && !s.match(/^\d+$/)
  );

  if (actionSegments.length > 0) {
    const subAction = actionSegments
      .join('_')
      .replace(/-/g, '_')
      .toUpperCase();
    return `${prefix}_${entityUpper}_${subAction}`;
  }

  return `${prefix}_${entityUpper}`;
}

/**
 * Extract entity ID from route params.
 * Looks for common param patterns: :id, :productId, :orderId, etc.
 */
function extractEntityId(req: Request): string | null {
  const params = req.params;
  if (!params) return null;

  // Check common ID param names
  for (const key of ['id', 'productId', 'orderId', 'variantId', 'categoryId', 'supplierId', 'voucherId']) {
    if (params[key]) return params[key];
  }

  return null;
}

/**
 * Strip sensitive fields from an object for safe logging.
 */
function sanitizeBody(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (SENSITIVE_FIELDS.has(key)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }

  const json = JSON.stringify(sanitized);
  // Limit detail length to prevent huge payloads (e.g., base64 images)
  if (json.length > 2000) {
    return json.substring(0, 2000) + '...[TRUNCATED]';
  }
  return json;
}

/**
 * Middleware that logs mutating requests to the AuditLog table.
 * Only logs successful responses (2xx status codes).
 *
 * Usage: app.use('/api/products', auditLogger, productRoutes);
 * Or globally: app.use(auditLogger);
 */
export const auditLogger = (req: Request, res: Response, next: NextFunction): void => {
  // Only log mutating methods
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    next();
    return;
  }

  // Capture original path before route matching may alter it
  const originalPath = req.originalUrl.split('?')[0];

  res.on('finish', () => {
    // Only log successful requests (2xx)
    if (res.statusCode < 200 || res.statusCode >= 300) return;

    // Only log if we have an authenticated user
    const userId = req.user?.userId;
    if (!userId) return;

    const action = inferAction(req.method, originalPath);
    const entity = inferEntity(originalPath);
    const entityId = extractEntityId(req);
    const details = sanitizeBody(req.body);
    const ipAddress = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || null;

    // Fire and forget — don't block the response
    prisma.auditLog
      .create({
        data: {
          userId,
          action,
          entity: entity || 'Unknown',
          entityId,
          details,
          ipAddress,
        },
      })
      .catch((err) => {
        console.error('[AuditLogger] Failed to write audit log:', err.message);
      });
  });

  next();
};
