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
// Chỉ ADMIN được xoá GRN. STAFF tạo nhầm phải nhờ ADMIN xoá hoặc Reject (REJECTED).
router.delete('/:id', authorize('ADMIN'), grnController.remove);
// Bulk-import tự động xác nhận phiếu (cộng tồn kho) nên chỉ ADMIN được dùng,
// tránh bypass quy tắc "chỉ ADMIN được duyệt"
router.post('/bulk-import', authorize('ADMIN'), grnController.bulkImport);

export default router;
