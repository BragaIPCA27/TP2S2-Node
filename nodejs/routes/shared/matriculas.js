import express from 'express';
import { MatriculaController } from '../../controllers/shared/MatriculaController.js';
import { requireLogin, requireAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

// GET routes
router.get('/', requireLogin, MatriculaController.listAll);
router.get('/aluno/:login', requireLogin, MatriculaController.getByAluno);
router.get('/:id', requireLogin, MatriculaController.getDetail);

// POST routes
router.post('/', requireLogin, MatriculaController.create);
router.post('/:id/approve', requireAdmin, MatriculaController.approve);
router.post('/:id/reject', requireAdmin, MatriculaController.reject);
router.post('/:id/cancel', requireLogin, MatriculaController.requestCancel);
router.post('/:id/delete', requireAdmin, MatriculaController.delete);

export default router;
