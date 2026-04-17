import { Router } from 'express';
import { validate } from '../middlewares/validate.js';
import { verifyToken } from '../middlewares/auth.js';
import { authorize } from '../middlewares/authorize.js';
import * as userController from '../controllers/userController.js';
import * as addressController from '../controllers/addressController.js';
import {
  updateProfileSchema,
  changePasswordSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
  listUsersSchema,
} from '../validations/userValidation.js';
import {
  createAddressSchema,
  updateAddressSchema,
} from '../validations/addressValidation.js';

import {upload} from "../middlewares/upload.js";
const router = Router();

// ─── Customer (me) ──────────────────────────────────────
router.put('/me', verifyToken, validate(updateProfileSchema), userController.updateProfile);
router.put('/me/password', verifyToken, validate(changePasswordSchema), userController.changePassword);

// Update profile picture
router.post('/me/uploadAvatar', verifyToken, upload.single("file"), userController.uploadAvatar);
// Addresses
router.get('/me/addresses', verifyToken, addressController.list);
router.post('/me/addresses', verifyToken, validate(createAddressSchema), addressController.create);
router.put('/me/addresses/:id', verifyToken, validate(updateAddressSchema), addressController.update);
router.delete('/me/addresses/:id', verifyToken, addressController.remove);
router.put('/me/addresses/:id/default', verifyToken, addressController.setDefault);

// ─── Admin ──────────────────────────────────────────────
router.get('/', verifyToken, authorize('ADMIN', 'STAFF'), validate(listUsersSchema), userController.adminList);
router.get('/:id/analytics', verifyToken, authorize('ADMIN'), userController.getUserAnalytics);
router.get('/:id', verifyToken, authorize('ADMIN', 'STAFF'), userController.adminGetById);
router.post('/', verifyToken, authorize('ADMIN'), validate(adminCreateUserSchema), userController.adminCreate);
router.put('/:id', verifyToken, authorize('ADMIN'), validate(adminUpdateUserSchema), userController.adminUpdate);
router.delete('/:id', verifyToken, authorize('ADMIN'), userController.adminDeactivate);

export default router;
