import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as reviewController from '../controllers/reviewController.js';
import {
  createReviewSchema,
  updateReviewSchema,
  listReviewsSchema,
} from '../validations/reviewValidation.js';

const router = Router();

// Public
router.get('/product/:productId', validate(listReviewsSchema), reviewController.getProductReviews);

// Admin
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), reviewController.adminList);

// Authenticated
router.post('/', verifyToken, validate(createReviewSchema), reviewController.create);
router.put('/:id', verifyToken, validate(updateReviewSchema), reviewController.update);
router.delete('/:id', verifyToken, reviewController.remove);
router.post('/:id/report', verifyToken, reviewController.report);

// Admin: dismiss reported review
router.put('/:id/dismiss-report', verifyToken, authorize('ADMIN'), reviewController.dismissReport);

export default router;
