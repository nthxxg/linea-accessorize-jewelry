import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as orderController from '../controllers/orderController.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validations/orderValidation.js';

const router = Router();

// Customer routes
router.post('/', verifyToken, validate(createOrderSchema), orderController.createOrder);
router.get('/me', verifyToken, orderController.getMyOrders);
router.get('/me/:id', verifyToken, orderController.getMyOrderDetail);
router.put('/me/:id/cancel', verifyToken, orderController.cancelMyOrder);

// Admin/Staff routes
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), orderController.adminList);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), orderController.adminGetDetail);
router.put('/:id/status', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateOrderStatusSchema), orderController.adminUpdateStatus);
router.put('/:id/cancel', verifyToken, authorize('ADMIN'), orderController.adminCancel);

export default router;
