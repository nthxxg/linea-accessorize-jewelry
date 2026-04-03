import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as blogController from '../controllers/blogController.js';

const router = Router();

// Public
router.get('/', blogController.listPublished);
router.get('/slug/:slug', blogController.getBySlug);

// Admin
router.get('/admin', verifyToken, authorize('ADMIN', 'STAFF'), blogController.adminList);
router.get('/admin/:id', verifyToken, authorize('ADMIN', 'STAFF'), blogController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), blogController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), blogController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), blogController.remove);

export default router;
