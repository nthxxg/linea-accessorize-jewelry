import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import * as notificationController from '../controllers/notificationController.js';

const router = Router();

router.use(verifyToken);

router.get('/', notificationController.list);
router.put('/:id/read', notificationController.markAsRead);
router.put('/read-all', notificationController.markAllAsRead);
router.delete('/:id', notificationController.remove);

export default router;
