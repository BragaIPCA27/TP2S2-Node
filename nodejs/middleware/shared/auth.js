import { isLoggedIn } from '../../utils/helpers.js';
import { ROLES } from '../../constants/roles.js';

export const requireLogin = (req, res, next) => {
  if (!isLoggedIn(req)) {
    return res.redirect('/login');
  }
  next();
};

export const requireAdmin = (req, res, next) => {
  if (!isLoggedIn(req)) {
    return res.redirect('/login');
  }

  const role = String(req.session.user.grupo_nome || req.session.user.grupo || '').toUpperCase();
  if (role !== ROLES.GESTOR) {
    if (req.accepts('html')) {
      return res.status(403).render('error', {
        message: 'Acesso negado. Requer perfil de Gestor.',
        user: req.session.user,
      });
    }
    return res.status(403).json({ error: 'Access denied. Gestor role required.' });
  }

  next();
};

export const ensureAdminProfileComplete = (req, res, next) => {
  if (!isLoggedIn(req)) {
    return next();
  }

  const role = String(req.session.user.grupo_nome || req.session.user.grupo || '').toUpperCase();
  if (role !== ROLES.GESTOR) {
    return next();
  }

  const perfil = req.session.user.perfil || {};
  const isComplete = perfil.nome && perfil.email && perfil.telefone && perfil.morada;

  const currentPath = req.path;
  const allowedPaths = ['/perfil_admin', '/logout', '/'];

  if (!isComplete && !allowedPaths.includes(currentPath)) {
    return res.redirect('/perfil_admin?complete=1');
  }

  next();
};

export const requireFuncionarioOrAdmin = (req, res, next) => {
  if (!isLoggedIn(req)) {
    return res.redirect('/login');
  }

  const role = String(req.session.user.grupo_nome || req.session.user.grupo || '').toUpperCase();
  if (role !== ROLES.FUNCIONARIO && role !== ROLES.GESTOR) {
    if (req.accepts('html')) {
      return res.status(403).render('error', {
        message: 'Acesso negado. Requer perfil de Funcionário ou Gestor.',
        user: req.session.user,
      });
    }
    return res.status(403).json({ error: 'Access denied. Funcionário or Gestor role required.' });
  }

  next();
};

export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  if (req.accepts('html')) {
    return res.status(status).render('error', {
      message,
      user: req.session?.user || null,
    });
  }

  res.status(status).json({
    error: message,
  });
};
