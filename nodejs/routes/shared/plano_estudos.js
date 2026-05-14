import express from 'express';
import { PlanoEstudosController } from '../../controllers/shared/PlanoEstudosController.js';
import { requireLogin, requireAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

router.get('/', requireLogin, PlanoEstudosController.list);
router.post('/inserir', requireAdmin, PlanoEstudosController.create);
router.get('/remover', requireAdmin, PlanoEstudosController.delete);

export default router;
