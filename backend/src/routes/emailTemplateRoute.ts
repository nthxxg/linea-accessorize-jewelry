import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as emailTemplateController from '../controllers/emailTemplateController.js';

const router = Router();

// All email template routes require ADMIN access
router.get('/', verifyToken, authorize('ADMIN'), emailTemplateController.list);
router.get('/:slug', verifyToken, authorize('ADMIN'), emailTemplateController.getBySlug);
router.put('/:slug', verifyToken, authorize('ADMIN'), emailTemplateController.update);

export default router;
