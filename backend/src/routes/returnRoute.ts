import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as returnController from '../controllers/returnController.js';

const router = Router();

// Admin/Staff routes
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), returnController.list);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), returnController.getDetail);
router.put('/:id/approve', verifyToken, authorize('ADMIN', 'STAFF'), returnController.approve);
router.put('/:id/reject', verifyToken, authorize('ADMIN', 'STAFF'), returnController.reject);
router.post('/:id/refund', verifyToken, authorize('ADMIN', 'STAFF'), returnController.processRefund);

export default router;
