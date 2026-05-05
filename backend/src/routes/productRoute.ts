import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import { uploadProductMulter, uploadProductImagesMulter } from '../middlewares/upload.js';
import * as productController from '../controllers/productController.js';
import { listProductsSchema } from '../validations/productValidation.js';
import variantRoutes from './variantRoute.js';

const router = Router();

// Public routes
router.get('/autocomplete', productController.autocomplete);
router.get('/', validate(listProductsSchema), productController.list);
router.get('/slug/:slug', productController.getBySlug);
router.get('/by-id/:id', productController.getPublicById); // must be registered BEFORE the admin '/:id' below
router.get('/related/:slug', productController.getRelated);

// Protected routes (ADMIN, STAFF)
router.get('/admin', verifyToken, authorize('ADMIN', 'STAFF'), validate(listProductsSchema), productController.listAdmin);
router.post('/images/upload', verifyToken, authorize('ADMIN', 'STAFF'), uploadProductMulter.single('file'), productController.uploadProductImage);
router.delete('/images', verifyToken, authorize('ADMIN', 'STAFF'), productController.deleteProductImage);
router.patch('/bulk-status', verifyToken, authorize('ADMIN'), productController.bulkUpdateStatus);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), productController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), uploadProductImagesMulter.array('images', 8), productController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), uploadProductImagesMulter.array('images', 8), productController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), productController.remove);

// Variant routes nested under products
router.use('/:productId/variants', variantRoutes);

export default router;
