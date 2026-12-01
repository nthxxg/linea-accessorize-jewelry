import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as grnController from '../controllers/grnController.js';

const router = Router();

router.use(verifyToken);

router.get('/', authorize('ADMIN', 'STAFF'), grnController.list);
router.get('/:id', authorize('ADMIN', 'STAFF'), grnController.getDetail);
router.post('/', authorize('ADMIN', 'STAFF'), grnController.create);
router.put('/:id/confirm', authorize('ADMIN'), grnController.confirm);
router.put('/:id/reject', authorize('ADMIN'), grnController.reject);
router.put('/:id', authorize('ADMIN', 'STAFF'), grnController.update);
// Only ADMIN can delete a GRN. If a STAFF member creates one by mistake, they must ask an ADMIN to delete it or mark it as “Rejected” (REJECTED).
router.delete('/:id', authorize('ADMIN'), grnController.remove);
// Bulk import automatically confirms the form (and updates inventory), so only ADMINs can use it,
// Avoid bypassing the “Only ADMIN can approve” rule
router.post('/bulk-import', authorize('ADMIN'), grnController.bulkImport);

export default router;
