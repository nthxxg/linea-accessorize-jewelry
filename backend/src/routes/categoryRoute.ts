import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as categoryController from '../controllers/categoryController.js';
import {
  createCategorySchema,
  updateCategorySchema,
  listCategoriesSchema,
} from '../validations/categoryValidation.js';

const router = Router();

// Public routes
router.get('/', validate(listCategoriesSchema), categoryController.list);
router.get('/tree', categoryController.tree);
router.get('/:id', categoryController.getById);

// Protected routes (ADMIN, STAFF)
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createCategorySchema), categoryController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateCategorySchema), categoryController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), categoryController.remove);

export default router;
