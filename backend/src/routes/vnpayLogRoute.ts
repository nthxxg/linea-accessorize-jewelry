import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as vnpayLogController from '../controllers/vnpayLogController.js';

const router = Router();

router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), vnpayLogController.list);

export default router;
