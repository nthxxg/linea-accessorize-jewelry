import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as systemSettingController from '../controllers/systemSettingController.js';

const router = Router();

router.use(verifyToken, authorize('ADMIN'));

router.get('/', systemSettingController.getAll);
router.get('/:key', systemSettingController.getByKey);
router.put('/:key', systemSettingController.upsert);
router.delete('/:key', systemSettingController.remove);

export default router;
