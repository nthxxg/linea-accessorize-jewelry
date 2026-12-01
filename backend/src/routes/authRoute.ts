import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { emailRateLimiter, signinRateLimiter } from '../middlewares/rateLimiter.js';
import * as authController from '../controllers/authController.js';
import {
  signupSchema,
  signinSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationByEmailSchema,
} from '../validations/authValidation.js';

const router = Router();

// Public routes
router.post('/signup', validate(signupSchema), authController.signup);
router.post('/signin', signinRateLimiter, validate(signinSchema), authController.signin);
router.post('/logout', authController.logout);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', emailRateLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
// Public resend — Used when the access token has expired or is rate-limited to prevent spam
router.post('/resend-verification-by-email', emailRateLimiter, validate(resendVerificationByEmailSchema), authController.resendVerificationByEmail);

// Protected routes
router.get('/me', verifyToken, authController.getProfile);
router.post('/resend-verification', emailRateLimiter, verifyToken, authController.resendVerification);

export default router;
