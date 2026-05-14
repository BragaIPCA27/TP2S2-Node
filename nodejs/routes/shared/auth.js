import express from 'express';
import { AuthController } from '../../controllers/shared/AuthController.js';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

// Ensure upload directory exists and use diskStorage so we can rely on saved filename
const perfisDir = path.join(process.cwd(), 'public', 'img', 'perfis');
if (!fs.existsSync(perfisDir)) {
  fs.mkdirSync(perfisDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, perfisDir);
  },
  filename: function (req, file, cb) {
    const ext = (file.mimetype || '').split('/').pop() || 'jpg';
    const name = 'perfil_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    cb(null, name);
  }
});

const upload = multer({ storage });

const router = express.Router();

// GET routes
router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('login', { error: null, success: null });
});

router.get('/register', AuthController.registerForm);

router.get('/logout', AuthController.logout);

// POST routes
router.post('/login', AuthController.login);
router.post('/register', upload.single('foto_aluno'), AuthController.register);

export default router;
