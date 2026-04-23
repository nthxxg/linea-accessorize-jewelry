import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as reportController from '../controllers/reportController.js';

const router = Router();

router.use(verifyToken, authorize('ADMIN', 'STAFF'));

router.get('/dashboard', reportController.dashboard);
router.get('/revenue', reportController.revenueByMonth);
router.get('/revenue-comparison', reportController.revenueComparison);
router.get('/revenue-by-category', reportController.revenueByCategory);
router.get('/orders-by-status', reportController.ordersByStatus);
router.get('/products-by-status', reportController.productsByStatus);
router.get('/products-by-category', reportController.productsByCategory);
router.get('/top-selling', reportController.topSelling);
router.get('/customer-analytics', reportController.customerAnalytics);
router.get('/export', reportController.exportReport);

export default router;
