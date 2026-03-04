import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as bannerController from '../controllers/bannerController.js';

const router = Router();

// Public: active banners
router.get('/', bannerController.getActive);

// Admin management
router.get('/all', verifyToken, authorize('ADMIN'), bannerController.getAll);
router.post('/', verifyToken, authorize('ADMIN'), bannerController.create);
router.put('/:id', verifyToken, authorize('ADMIN'), bannerController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), bannerController.remove);

export default router;
