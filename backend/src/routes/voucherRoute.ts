import { Router } from 'express';
import { validate as validateMiddleware } from '../middlewares/validate.js';
import { verifyToken, optionalAuth } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as voucherController from '../controllers/voucherController.js';
import {
  createVoucherSchema,
  updateVoucherSchema,
  validateVoucherSchema,
} from '../validations/voucherValidation.js';

const router = Router();

// Public: list active vouchers visible on storefront (no auth required)
router.get('/public', voucherController.listPublic);

// Public (optional auth): validate voucher code
// Guest preview discount; usageLimitPerUser is only checked when a userId is provided (re-checked during createOrder)
router.post('/validate', optionalAuth, validateMiddleware(validateVoucherSchema), voucherController.validate);

// Admin management
router.get('/', verifyToken, authorize('ADMIN'), voucherController.list);
router.get('/:id', verifyToken, authorize('ADMIN'), voucherController.getById);
router.post('/', verifyToken, authorize('ADMIN'), validateMiddleware(createVoucherSchema), voucherController.create);
router.put('/:id', verifyToken, authorize('ADMIN'), validateMiddleware(updateVoucherSchema), voucherController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), voucherController.remove);

export default router;
