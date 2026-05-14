import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/jwt.js';
import * as paymentService from '../services/paymentService.js';

export const createVNPayUrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req.user as JwtPayload | undefined)?.userId ?? null;
    const ipAddr =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    const result = await paymentService.createVNPayUrl(userId, req.body, ipAddr);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// VNPay calls this server-to-server. Always responds 200 OK with a JSON
// `{ RspCode, Message }` body — VNPay treats HTTP 200 as receipt confirmation
// regardless of the business outcome encoded in RspCode.
export const vnpayIpn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await paymentService.handleVNPayIpn(req.query as Record<string, string>);
    res.status(200).json(result);
  } catch (error) {
    // Never leak a 5xx to VNPay — they'd retry. Log internally and respond 99.
    console.error('[VNPay IPN] unexpected error:', error);
    res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
    // intentionally not calling next(error) — already responded.
    void next;
  }
};

// Frontend hits this from /ket-qua-thanh-toan to render the result safely.
// Read-only: no DB mutations beyond the audit log.
export const vnpayVerifyReturn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await paymentService.verifyVNPayReturn(req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const manualPaymentUpdate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staffId = req.user!.userId;
    const result = await paymentService.manualPaymentUpdate(req.params.orderId, staffId, req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const reconciliation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await paymentService.getReconciliation(req.query as Record<string, string>);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const confirmRefund = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staffId = req.user!.userId;
    const data = await paymentService.confirmRefund(req.params.orderId, staffId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
