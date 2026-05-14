import express from 'express';
import { CursoController } from '../../controllers/shared/CursoController.js';
import { requireAdmin } from '../../middleware/shared/auth.js';

const router = express.Router();

// GET routes
router.get('/', CursoController.listAll);
router.get('/:id', CursoController.getDetail);

// POST/PUT/DELETE routes (admin only)
router.post('/', requireAdmin, CursoController.create);
router.put('/:id', requireAdmin, CursoController.update);
router.delete('/:id', requireAdmin, CursoController.delete);

export default router;
