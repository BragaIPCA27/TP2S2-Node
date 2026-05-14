import express from 'express';
import { NotificacaoController } from '../../controllers/shared/NotificacaoController.js';
import { requireLogin, requireAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

router.get('/', requireLogin, NotificacaoController.list);
router.post('/read', requireLogin, NotificacaoController.markAsRead);
router.post('/admin/dismiss', requireAdmin, NotificacaoController.dismissAdmin);
router.post('/:id/dismiss', requireLogin, NotificacaoController.dismiss);

export default router;
