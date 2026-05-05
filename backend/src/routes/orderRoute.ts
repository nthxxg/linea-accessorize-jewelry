import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken, optionalAuth } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as orderController from '../controllers/orderController.js';
import * as returnController from '../controllers/returnController.js';
import {
  createOrderSchema,
  updateOrderStatusSchema,
  cancelMyOrderSchema,
  adminCancelOrderSchema,
} from '../validations/orderValidation.js';

const router = Router();

// Customer routes
router.post('/', optionalAuth, validate(createOrderSchema), orderController.createOrder);
router.get('/me', verifyToken, orderController.getMyOrders);
router.get('/me/:id', verifyToken, orderController.getMyOrderDetail);
router.put('/me/:id/cancel', verifyToken, validate(cancelMyOrderSchema), orderController.cancelMyOrder);
router.post('/me/:id/return', verifyToken, returnController.createReturnRequest);

// Admin/Staff routes
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), orderController.adminList);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), orderController.adminGetDetail);
router.put('/:id/status', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateOrderStatusSchema), orderController.adminUpdateStatus);
router.put('/:id/cancel', verifyToken, authorize('ADMIN'), validate(adminCancelOrderSchema), orderController.adminCancel);

export default router;
