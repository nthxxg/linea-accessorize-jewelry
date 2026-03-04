import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import * as authController from '../controllers/authController.js';
import {
  signupSchema,
  signinSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validations/authValidation.js';

const router = Router();

// Public routes — /signup and /signin renamed from /register and /login to match frontend page routes
router.post('/signup', validate(signupSchema), authController.signup);
router.post('/signin', validate(signinSchema), authController.signin);
router.post('/logout', authController.logout);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

// Protected routes
router.get('/me', verifyToken, authController.getProfile);

export default router;
