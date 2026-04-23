import { Request, Response, NextFunction } from 'express';
import * as returnService from '../services/returnService.js';
import { uploadReturnEvidence } from '../middlewares/upload.js';
import { ApiError } from '../utils/ApiError.js';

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

/** POST /api/returns/upload-evidence — Upload return evidence images to Cloudinary */
export const uploadEvidence = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      throw new ApiError(400, 'No files uploaded');
    }

    const results = await Promise.all(
      files.map((f) => uploadReturnEvidence(f.buffer, f.mimetype)),
    );

    const urls = results.map((r) => r.secure_url);
    res.json({ success: true, data: urls });
  } catch (error) {
    next(error);
  }
};
