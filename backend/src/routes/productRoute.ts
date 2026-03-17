import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import { uploadProductMulter } from '../middlewares/upload.js';
import * as productController from '../controllers/productController.js';
import {
  createProductSchema,
  updateProductSchema,
  listProductsSchema,
} from '../validations/productValidation.js';

const router = Router();

// Public routes
router.get('/', validate(listProductsSchema), productController.list);
router.get('/slug/:slug', productController.getBySlug);
router.get('/related/:slug', productController.getRelated);

// Protected routes (ADMIN, STAFF)
router.get('/admin', verifyToken, authorize('ADMIN', 'STAFF'), validate(listProductsSchema), productController.listAdmin);
router.post('/images/upload', verifyToken, authorize('ADMIN', 'STAFF'), uploadProductMulter.single('file'), productController.uploadProductImage);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), productController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createProductSchema), productController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateProductSchema), productController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), productController.remove);

export default router;
