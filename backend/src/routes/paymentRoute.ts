import { Router } from 'express';
import { verifyToken, optionalAuth } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as paymentController from '../controllers/paymentController.js';

const router = Router();

// Authenticated: generate payment URL
router.post('/vnpay/create-url', optionalAuth, paymentController.createVNPayUrl);

// Public: VNPay IPN callback
router.get('/vnpay/callback', paymentController.vnpayCallback);

// Admin: manual payment update and reconciliation
router.put('/:orderId/manual', verifyToken, authorize('ADMIN', 'STAFF'), paymentController.manualPaymentUpdate);
router.get('/reconcile', verifyToken, authorize('ADMIN'), paymentController.reconciliation);
router.put('/:orderId/confirm-refund', verifyToken, authorize('ADMIN'), paymentController.confirmRefund);

export default router;
