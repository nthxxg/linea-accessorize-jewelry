import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as grnController from '../controllers/grnController.js';

const router = Router();

router.use(verifyToken, authorize('ADMIN', 'STAFF'));

router.get('/', grnController.list);
router.get('/:id', grnController.getDetail);
router.post('/', grnController.create);
router.put('/:id/confirm', grnController.confirm);
router.put('/:id', grnController.update);
router.delete('/:id', grnController.remove);
router.post('/bulk-import', grnController.bulkImport);

export default router;
