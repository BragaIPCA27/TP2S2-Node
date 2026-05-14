import express from 'express';
import { DisciplinaController } from '../../controllers/shared/DisciplinaController.js';
import { requireAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

// GET routes
router.get('/', DisciplinaController.listAll);
router.get('/curso/:cursoId', DisciplinaController.getByCurso);
router.get('/:id', DisciplinaController.getDetail);

// POST/PUT/DELETE routes (admin only)
router.post('/', requireAdmin, DisciplinaController.create);
router.put('/:id', requireAdmin, DisciplinaController.update);
router.delete('/:id', requireAdmin, DisciplinaController.delete);

export default router;
