import express from 'express';
import { PautaController } from '../../controllers/shared/PautaController.js';
import { requireLogin, requireFuncionarioOrAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

// GET routes
router.get('/', requireLogin, PautaController.listAll);
router.get(
  '/:disciplinaId/:login',
  requireLogin,
  PautaController.getByDisciplinaAndAluno
);
router.get('/:id', requireLogin, PautaController.getDetail);

// POST/PUT routes (funcionario or admin only)
router.post('/', requireFuncionarioOrAdmin, PautaController.create);
router.put('/:id/grades/:login', requireFuncionarioOrAdmin, PautaController.saveGrade);
router.put(
  '/:disciplinaId/:login',
  requireFuncionarioOrAdmin,
  PautaController.updateGrade
);
router.delete('/:id', requireFuncionarioOrAdmin, PautaController.delete);

export default router;
