import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as materialController from '../controllers/materialController.js';
import {
  createMaterialSchema,
  updateMaterialSchema,
  listMaterialsSchema,
} from '../validations/materialValidation.js';

const router = Router();

// Public
router.get('/distinct', materialController.distinct);
router.get('/', validate(listMaterialsSchema), materialController.list);

// Protected (ADMIN only)
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), materialController.getById);
router.post('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(createMaterialSchema), materialController.create);
router.put('/:id', verifyToken, authorize('ADMIN', 'STAFF'), validate(updateMaterialSchema), materialController.update);
router.delete('/:id', verifyToken, authorize('ADMIN', 'STAFF'), materialController.remove);

export default router;
