import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as brandController from '../controllers/brandController.js';
import {
  createBrandSchema,
  updateBrandSchema,
  listBrandsSchema,
} from '../validations/brandValidation.js';

const router = Router();

// Public routes
router.get('/', validate(listBrandsSchema), brandController.list);
router.get('/:id', brandController.getById);

// Protected routes (ADMIN, STAFF)
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createBrandSchema), brandController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateBrandSchema), brandController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), brandController.remove);

export default router;
