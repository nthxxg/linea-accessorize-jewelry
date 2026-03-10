import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as auditLogController from '../controllers/auditLogController.js';

const router = Router();

// Read-only, admin/staff access
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), auditLogController.list);

export default router;
