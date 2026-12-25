import { Request, Response, NextFunction } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import * as returnService from '../services/returnService.js';
import { uploadReturnEvidence } from '../middlewares/upload.js';
import { ApiError } from '../utils/ApiError.js';
import prisma from '../config/database.js';

/** POST /api/orders/me/:id/return — Customer submits return request */
export const createReturnRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const orderId = req.params.id;
    const result = await returnService.createReturnRequest(userId, orderId, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/** GET /api/returns — Admin lists return requests */
export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await returnService.listReturnRequests(req.query as Record<string, string>);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

/** GET /api/returns/:id — Admin gets return request detail */
export const getDetail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await returnService.getReturnRequestDetail(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

/** PUT /api/returns/:id/approve — Admin approves return */
export const approve = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staffId = req.user!.userId;
    const result = await returnService.approveReturnRequest(req.params.id, staffId, req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/** PUT /api/returns/:id/reject — Admin rejects return */
export const reject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staffId = req.user!.userId;
    const result = await returnService.rejectReturnRequest(req.params.id, staffId, req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/** POST /api/returns/:id/refund — Admin processes refund */
export const processRefund = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staffId = req.user!.userId;
    const result = await returnService.processRefund(req.params.id, staffId, req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/** PUT /api/returns/:id/cancel — Admin cancels approved return (e.g. customer didn't ship back) */
export const cancel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staffId = req.user!.userId;
    const result = await returnService.cancelReturnRequest(req.params.id, staffId, req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/returns/upload-signature?orderId={id}
 *
 * Returns a short-lived Cloudinary signature so the customer can upload
 * evidence files DIRECTLY to Cloudinary (bypassing this backend). Relaying a
 * large video through this backend exceeded the frontend's 15s request timeout.
 *
 * The signature is scoped to a folder named after `orderId`, so a stolen
 * signature can only write into that order's folder. `createReturnRequest`
 * later validates that the saved URLs match this folder pattern.
 */
export const getUploadSignature = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const orderId = req.query.orderId as string | undefined;
    if (!orderId) throw ApiError.badRequest('orderId là bắt buộc');

    const order = await prisma.order.findFirst({
      where: { id: orderId, userId, status: 'DELIVERED' },
      select: { id: true },
    });
    if (!order) throw ApiError.forbidden('Đơn hàng không hợp lệ hoặc không đủ điều kiện đổi trả');

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `linea-accessorize-jewelry/returns/${orderId}`;

    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      process.env.CLOUDINARY_API_SECRET!,
    );

    res.json({
      success: true,
      data: {
        signature,
        timestamp,
        folder,
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/returns/upload-evidence — Upload return evidence images to Cloudinary (proxy fallback) */
export const uploadEvidence = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const orderId = (req.body?.orderId ?? req.query?.orderId) as string | undefined;
    if (!orderId) throw ApiError.badRequest('orderId là bắt buộc');

    // Same ownership/eligibility check as the signature endpoint so both
    // upload paths (direct + proxy) share identical authorization rules.
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId, status: 'DELIVERED' },
      select: { id: true },
    });
    if (!order) throw ApiError.forbidden('Đơn hàng không hợp lệ hoặc không đủ điều kiện đổi trả');

    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      throw new ApiError(400, 'No files uploaded');
    }

    const folder = `linea-accessorize-jewelry/returns/${orderId}`;
    const results = await Promise.all(
      files.map((f) => uploadReturnEvidence(f.buffer, f.mimetype, folder)),
    );

    const urls = results.map((r) => r.secure_url);
    res.json({ success: true, data: urls });
  } catch (error) {
    next(error);
  }
};
