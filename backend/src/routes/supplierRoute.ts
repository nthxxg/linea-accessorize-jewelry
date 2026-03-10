import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as supplierController from '../controllers/supplierController.js';
import {
  createSupplierSchema,
  updateSupplierSchema,
  listSuppliersSchema,
} from '../validations/supplierValidation.js';

const router = Router();

// All supplier routes are admin/staff only
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(listSuppliersSchema), supplierController.list);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), supplierController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createSupplierSchema), supplierController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateSupplierSchema), supplierController.update);
router.delete('/:id', verifyToken, authorize('ADMIN'), supplierController.remove);

export default router;
