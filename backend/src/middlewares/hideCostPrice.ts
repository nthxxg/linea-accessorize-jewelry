/**
 * Hide Cost Price Middleware (LQ-103)
 *
 * Removes every `costPrice` key, at any depth, from JSON responses unless the
 * user is ADMIN or STAFF. Hidden by default, so a new endpoint is safe too.
 *
 * Must be registered BEFORE the routes.
 */
import { Request, Response, NextFunction } from 'express';

const dropCostPrice = (key: string, value: unknown) => (key === 'costPrice' ? undefined : value);

export const hideCostPrice = (req: Request, res: Response, next: NextFunction): void => {
  const sendJson = res.json.bind(res);

  res.json = (body?: unknown) => {
    // Read req.user here, not above: verifyToken/optionalAuth set it after this middleware runs
    if (req.user?.role === 'ADMIN' || req.user?.role === 'STAFF') return sendJson(body);

    // Same steps as Express res.json; send() alone would label a string as text/html
    if (!res.get('Content-Type')) res.set('Content-Type', 'application/json');
    return res.send(JSON.stringify(body, dropCostPrice));
  };

  next();
};
