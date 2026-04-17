import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as inventoryController from '../controllers/inventoryController.js';

const router = Router();

router.use(verifyToken, authorize('ADMIN', 'STAFF'));

router.get('/stats', inventoryController.getStats);
router.get('/', inventoryController.list);
router.get('/transactions', inventoryController.listTransactions);
router.get('/low-stock', inventoryController.lowStockAlerts);
router.post('/', inventoryController.createTransaction);

export default router;
