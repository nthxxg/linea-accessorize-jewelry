import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as sizeController from '../controllers/sizeController.js';
import {
  createSizeSchema,
  updateSizeSchema,
  listSizesSchema,
} from '../validations/sizeValidation.js';

const router = Router();

// Public
router.get('/', validate(listSizesSchema), sizeController.list);

// Protected (ADMIN only)
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), sizeController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createSizeSchema), sizeController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateSizeSchema), sizeController.update);
router.delete('/:id', verifyToken, authorize('ADMIN', 'STAFF'), sizeController.remove);

export default router;
