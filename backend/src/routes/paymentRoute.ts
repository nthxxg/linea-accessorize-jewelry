import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import * as paymentController from '../controllers/paymentController.js';

const router = Router();

// Authenticated: generate payment URL
router.post('/vnpay/create-url', verifyToken, paymentController.createVNPayUrl);

// Public: VNPay IPN callback
router.get('/vnpay/callback', paymentController.vnpayCallback);

export default router;
