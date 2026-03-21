import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as variantController from '../controllers/variantController.js';

const router = Router({ mergeParams: true });

// Public: list active variants for a product
router.get('/', variantController.listPublic);

// Protected (ADMIN, STAFF): full CRUD
router.get('/admin', verifyToken, authorize('ADMIN', 'STAFF'), variantController.list);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), variantController.create);
router.post('/generate', verifyToken, authorize('ADMIN', 'STAFF'), variantController.generate);
router.put('/:variantId', verifyToken, authorize('ADMIN', 'STAFF'), variantController.update);
router.delete('/bulk', verifyToken, authorize('ADMIN'), variantController.bulkRemove);
router.delete('/:variantId', verifyToken, authorize('ADMIN'), variantController.remove);

export default router;
