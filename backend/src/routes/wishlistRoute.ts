import { Router } from 'express';
import { verifyToken } from '../middlewares/auth.js';
import * as wishlistController from '../controllers/wishlistController.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

router.get('/', wishlistController.getWishlist);
router.post('/:productId', wishlistController.add);
router.delete('/:productId', wishlistController.remove);

export default router;
