import express from 'express';
import { UserController } from '../../controllers/admin/UserController.js';
import { requireLogin, requireAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

// GET routes
router.get('/', requireLogin, UserController.listAll);
router.get('/:login', requireLogin, UserController.getProfile);

// PUT routes
router.put('/:login', requireLogin, UserController.updateProfile);

// Admin approval routes
router.post('/:login/approve', requireAdmin, UserController.approveUser);
router.post('/:login/reject', requireAdmin, UserController.rejectUser);
router.post('/:login/delete', requireAdmin, UserController.deleteUser);

export default router;
