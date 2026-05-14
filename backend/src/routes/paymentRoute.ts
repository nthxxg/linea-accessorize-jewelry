import { Router } from 'express';
import { verifyToken, optionalAuth } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as paymentController from '../controllers/paymentController.js';

const router = Router();

// Customer (or guest) generates a payment URL for a PENDING VNPay order.
router.post('/vnpay/create-url', optionalAuth, paymentController.createVNPayUrl);

// VNPay server-to-server IPN — authoritative payment confirmation.
// Public (no auth); request authenticity is via HMAC-SHA512 signature.
router.get('/vnpay/ipn', paymentController.vnpayIpn);

// Frontend's /ket-qua-thanh-toan page hits this to verify the return-URL
// signature and read current payment status. Read-only.
router.get('/vnpay/verify-return', optionalAuth, paymentController.vnpayVerifyReturn);

// Backwards-compat: the previous handler was at /vnpay/callback. Aliased to
// /vnpay/ipn so any pre-existing VNPay portal config keeps working until you
// switch the merchant portal IPN URL to the new path.
router.get('/vnpay/callback', paymentController.vnpayIpn);

// Admin: manual payment update + reconciliation + refund confirmation.
router.put('/:orderId/manual', verifyToken, authorize('ADMIN', 'STAFF'), paymentController.manualPaymentUpdate);
router.get('/reconcile', verifyToken, authorize('ADMIN'), paymentController.reconciliation);
router.put('/:orderId/confirm-refund', verifyToken, authorize('ADMIN'), paymentController.confirmRefund);

export default router;
