import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import { uploadReturnEvidenceMulter, validateReturnEvidenceFiles } from '../middlewares/upload.js';
import * as returnController from '../controllers/returnController.js';

const router = Router();

// Customer: get a short-lived Cloudinary signature for direct upload
router.get('/upload-signature', verifyToken, returnController.getUploadSignature);

// Customer: proxy upload (fallback when direct upload fails — CORS, quota, etc.)
router.post(
  '/upload-evidence',
  verifyToken,
  uploadReturnEvidenceMulter.array('files', 5),
  validateReturnEvidenceFiles,
  returnController.uploadEvidence,
);

// Admin/Staff routes
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), returnController.list);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), returnController.getDetail);
router.put('/:id/approve', verifyToken, authorize('ADMIN', 'STAFF'), returnController.approve);
router.put('/:id/reject', verifyToken, authorize('ADMIN', 'STAFF'), returnController.reject);
router.post('/:id/refund', verifyToken, authorize('ADMIN', 'STAFF'), returnController.processRefund);
router.put('/:id/cancel', verifyToken, authorize('ADMIN', 'STAFF'), returnController.cancel);

export default router;
