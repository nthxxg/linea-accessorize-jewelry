import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import * as cartController from '../controllers/cartController.js';
import { addToCartSchema, updateCartItemSchema } from '../validations/cartValidation.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

router.get('/', cartController.getCart);
router.post('/', validate(addToCartSchema), cartController.addToCart);
router.put('/:productId', validate(updateCartItemSchema), cartController.updateItem);
router.delete('/:productId', cartController.removeItem);
router.delete('/', cartController.clearCart);

export default router;
