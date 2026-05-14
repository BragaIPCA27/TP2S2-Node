import dotenv from 'dotenv';
import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from './models/User.js';
import { Notificacao } from './models/Notificacao.js';

// Import database connection
import { connectDB, closeDB, getDB } from './config/database.js';

// Import routes
import authRoutes from './routes/shared/auth.js';
import cursosRoutes from './routes/shared/cursos.js';
import disciplinasRoutes from './routes/shared/disciplinas.js';
import matriculasRoutes from './routes/shared/matriculas.js';
import pautasRoutes from './routes/shared/pautas.js';
import usersRoutes from './routes/admin/users.js';
import perfilRoutes from './routes/shared/perfil.js';
import adminPerfilRoutes from './routes/admin/perfil.js';
import adminManagementRoutes from './routes/admin/management.js';
import notificacoesRoutes from './routes/shared/notificacoes.js';
import planoEstudosRoutes from './routes/shared/plano_estudos.js';
import { PautaController } from './controllers/shared/PautaController.js';

// Import middleware
import { requireLogin, requireFuncionarioOrAdmin, ensureAdminProfileComplete, errorHandler } from './middleware/shared/auth.js';
import { ROLES, NORMALIZE_ROLE } from './constants/roles.js';

// Load environment variables
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
// ============================================
// MIDDLEWARE SETUP
// ============================================

app.use(morgan('dev'));
app.use(bodyParser.urlencoded({ extended: false, limit: '10mb' }));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(cookieParser());
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret-key-change-this',
    resave: false,
    saveUninitialized: true,
    store: new MongoStore({
      mongoUrl: MONGO_URI,
      dbName: process.env.MONGO_DB || 'ipca',
    }),
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24,
    },
  })
);

// View engine and static assets
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

const viewAliases = {
  login: 'shared/login',
  registar: 'shared/registar',
  index: 'shared/index',
  frontpage: 'shared/frontpage',
  error: 'shared/error',
  cursos: 'shared/cursos',
  'curso-detail': 'shared/curso-detail',
  disciplinas: 'shared/disciplinas',
  matriculas: 'shared/matriculas',
  pautas: 'shared/pautas',
  'pauta-detail': 'shared/pauta-detail',
  plano_estudos: 'shared/plano_estudos',
  perfil: 'shared/perfil',
  'admin-criar-admin': 'admin/admin-criar-admin',
  'admin-cursos': 'admin/admin-cursos',
  'admin-disciplinas': 'admin/admin-disciplinas',
  'admin-matriculas': 'admin/admin-matriculas',
  users: 'admin/users',
  perfil_admin: 'admin/perfil_admin',
};

app.use((req, res, next) => {
  res.locals.currentUrl = req.originalUrl;
  const originalRender = res.render.bind(res);
  res.render = (view, options, callback) => originalRender(viewAliases[view] || view, options, callback);
  next();
});

// Endpoint para navegação dinâmica AJAX
app.get('/dynamic', (req, res) => {
  const page = req.query.page;
  // Mapear nomes de páginas para ficheiros EJS parciais e locals mínimos seguros
  const allowedPages = {
    cursos: {
      view: 'cursos',
      locals: { cursos: [], user: null },
    },
    disciplinas: {
      view: 'disciplinas',
      locals: { disciplinas: [], user: null },
    },
    matriculas: {
      view: 'matriculas',
      locals: { matriculas: [], disponiveisParaMatricula: [], user: null },
    },
    pautas: {
      view: 'pautas',
      locals: { pautas: [], cursos: [], user: null },
    },
    plano_estudos: {
      view: 'plano_estudos',
      locals: {
        user: { grupo: 'ALUNO' },
        userPerfil: null,
        cursosList: [],
        discList: [],
        planosAgrupados: [],
        error: null,
        success: null,
      },
    },
  };
  if (!allowedPages[page]) {
    return res.status(404).send('<p>Página não encontrada.</p>');
  }
  res.render(allowedPages[page].view, { ...allowedPages[page].locals, layout: false });
});

app.get('/cursos', async (req, res, next) => {
  try {
    const db = getDB();
    const cursos = await db.collection('cursos').find({}).sort({ nome: 1 }).toArray();

    res.render('cursos', {
      cursos,
      user: req.session?.user || null,
      layout: false,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/disciplinas', requireLogin, async (req, res, next) => {
  try {
    const db = getDB();
    const disciplinas = await db.collection('disciplinas').find({}).sort({ nome: 1 }).toArray();

    res.render('disciplinas', {
      disciplinas,
      user: req.session?.user || null,
      error: null,
      success: null
    });
  } catch (error) {
    next(error);
  }
});

function normalizeGroup(grupo) {
  return String(grupo || '').trim().toUpperCase();
}
app.use(async (req, res, next) => {
  if (!req.session.user || req.path.startsWith('/api/')) {
    return next();
  }

  res.locals.notificationsOpen = req.query.notifications === 'open';
  res.locals.notifications = [];
  res.locals.notificationsCount = 0;

  const grupo = NORMALIZE_ROLE(req.session.user.grupo || req.session.user.grupo_nome);
  // Ensure session is updated to the unified role
  req.session.user.grupo = grupo;
  req.session.user.grupo_nome = grupo;

  if (![ROLES.ALUNO, ROLES.FUNCIONARIO, ROLES.GESTOR].includes(grupo)) {
    return next();
  }

  try {
    if (grupo === ROLES.GESTOR) {
      const db = getDB();
      const adminPerfil = await db.collection('admin_perfis').findOne({ login: req.session.user.login });
      res.locals.userPerfil = adminPerfil || {
        login: req.session.user.login,
        nome: req.session.user.login,
        email: '',
        telefone: '',
        morada: '',
        foto_path: null,
        grupo,
      };
    } else {
      res.locals.userPerfil = await User.getProfile(req.session.user.login);
    }
  } catch (error) {
    console.error('Error loading user profile context:', error);
    res.locals.userPerfil = null;
  }

  try {
    const login = req.session.user.login;
    if (grupo === ROLES.GESTOR) {
      const db = getDB();
      const countSafe = async (collection, filter) => {
        try {
          return await db.collection(collection).countDocuments(filter || {});
        } catch {
          return 0;
        }
      };

      const [pendingContas, pendingPerfis, pendingMatriculas, pendingCancelamentos, pendingCursosFuncionarios, adminPerfil, systemNotifications] = await Promise.all([
        countSafe('users', { approval_status: 'PENDING' }),
        countSafe('perfil_pedidos', { status: 'PENDING' }),
        countSafe('matriculas', { status: 'PENDING' }),
        countSafe('matriculas', { status: 'CANCEL_PENDING' }),
        countSafe('funcionario_curso_pedidos', { status: 'PENDING' }),
        db.collection('admin_perfis').findOne({ login }),
        Notificacao.listUnread(login),
      ]);

      const hiddenAdminNotifs = req.session.admin_notif_hidden && typeof req.session.admin_notif_hidden === 'object'
        ? req.session.admin_notif_hidden
        : {};

      const adminNotifications = [];
      const pushAdminNotification = (key, total, titulo, mensagem, link, acao) => {
        if (total > 0 && Number(hiddenAdminNotifs[key] ?? -1) !== total) {
          adminNotifications.push({
            type: 'admin',
            key,
            total,
            titulo,
            mensagem,
            link,
            acao,
          });
        }
      };

      pushAdminNotification('contas', pendingContas, 'Contas pendentes', `Tens ${pendingContas} conta(s) a aguardar aprovação.`, '/alunos_admin', 'Ir para utilizadores');
      pushAdminNotification('perfis', pendingPerfis, 'Perfis pendentes', `Tens ${pendingPerfis} pedido(s) de alteração de perfil por rever.`, '/alunos_admin', 'Ir para revisão de perfis');
      pushAdminNotification('matriculas', pendingMatriculas, 'Matrículas pendentes', `Tens ${pendingMatriculas} pedido(s) de matrícula para analisar.`, '/admin/matriculas', 'Ir para matrículas');
      pushAdminNotification('cancelamentos', pendingCancelamentos, 'Cancelamentos pendentes', `Tens ${pendingCancelamentos} pedido(s) de cancelamento para decidir.`, '/admin/matriculas', 'Ir para cancelamentos');
      pushAdminNotification('cursosfuncionarios', pendingCursosFuncionarios, 'Pedidos de cursos pendentes', `Tens ${pendingCursosFuncionarios} pedido(s) de acesso a cursos para rever.`, '/alunos_admin', 'Ir para pedidos de cursos');

      const profileIncomplete = !adminPerfil || !adminPerfil.nome || !adminPerfil.email || !adminPerfil.telefone || !adminPerfil.morada;
      if (profileIncomplete) {
        pushAdminNotification('perfilincompleto', 1, 'Perfil incompleto', 'Por favor, preenche o teu perfil com os dados necessários.', '/perfil_admin', 'Preencher perfil');
      }

      res.locals.notifications = [
        ...adminNotifications,
        ...systemNotifications.map((notification) => ({
          type: 'system',
          ...notification,
        })),
      ];
      res.locals.notificationsCount = adminNotifications.length + systemNotifications.length;
    } else {
      const [notifications, notificationsCount] = await Promise.all([
        Notificacao.listUnread(login),
        Notificacao.countUnread(login),
      ]);

      res.locals.notifications = notifications.map((notification) => ({
        type: 'system',
        ...notification,
      }));
      res.locals.notificationsCount = notificationsCount;
    }
  } catch (error) {
    console.error('Error loading notifications context:', error);
    res.locals.notifications = [];
    res.locals.notificationsCount = 0;
  }

  return next();
});

// Base auth/public routes
app.use('/auth', authRoutes);
app.use('/', authRoutes);
app.use('/', perfilRoutes);
app.use('/', adminPerfilRoutes);
app.use('/', adminManagementRoutes);

app.get('/', async (req, res) => {
  if (req.session.user) {
    return res.render('index', { user: req.session.user, userPerfil: res.locals.userPerfil || null, error: null, success: null });
  }
  try {
    const db = getDB();
    const [cursos, disciplinas] = await Promise.all([
      db.collection('cursos').find({}).sort({ nome: 1 }).toArray(),
      db.collection('disciplinas').find({}).toArray(),
    ]);
    const listaCursos = cursos.map((curso) => ({
      ...curso,
      disciplinas: { 1: [], 2: [] },
    }));

    return res.render('frontpage', {
      listaCursos,
      totais: {
        cursos: cursos.length,
        disciplinas: disciplinas.length,
      },
    });
  } catch (e) {
    console.error('Frontpage error:', e);
    return res.render('frontpage', {
      listaCursos: [],
      totais: { cursos: 0, disciplinas: 0 },
    });
  }
});

app.get('/frontpage', async (req, res) => res.redirect(302, '/'));

app.get('/index', requireLogin, ensureAdminProfileComplete, (req, res) => res.redirect(302, '/'));

// moved to route modules
// Matriculas page
app.get('/matriculas', requireLogin, (req, res) => {
  res.redirect('/api/matriculas');
});

// Pautas page - render via controller so visible URL remains friendly (/pautas)
app.get('/pautas', requireLogin, PautaController.listAll);
app.get('/pautas/:id', requireFuncionarioOrAdmin, PautaController.getDetail);
app.get(/^\/pautas\/([^/]+)$/, requireFuncionarioOrAdmin, (req, res, next) => {
  req.params.id = req.params[0];
  return PautaController.getDetail(req, res, next);
});
app.post('/pautas', requireLogin, PautaController.create);
app.put('/pautas/:id/grades/:login', requireLogin, PautaController.saveGrade);
app.put('/pautas/:disciplinaId/:login', requireLogin, PautaController.updateGrade);
app.delete('/pautas/:id', requireLogin, PautaController.delete);

// API routes (require login)
app.use('/api/cursos', requireLogin, cursosRoutes);
app.use('/api/disciplinas', requireLogin, disciplinasRoutes);
app.use('/api/matriculas', requireLogin, matriculasRoutes);
app.use('/api/pautas', requireLogin, pautasRoutes);
app.use('/api/users', requireLogin, usersRoutes);
app.use('/api/notificacoes', requireLogin, notificacoesRoutes);
app.use('/plano_estudos', requireLogin, planoEstudosRoutes);

// ============================================
// ERROR HANDLING
// ============================================

app.use((req, res) => {
  if (req.accepts('html')) {
    return res.status(404).render('shared/404', {
      user: req.session?.user || null,
    });
  }
  res.status(404).json({ error: 'Not Found' });
});

app.use(errorHandler);

// ============================================
// SERVER STARTUP
// ============================================

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start Express server on the first available port.
    const maxAttempts = 20;

    const listenOnPort = (port) =>
      new Promise((resolve, reject) => {
        const server = app.listen(port, () => resolve(port));

        server.on('error', (error) => {
          if (error.code === 'EADDRINUSE' && port < PORT + maxAttempts - 1) {
            resolve(listenOnPort(port + 1));
            return;
          }

          reject(error);
        });
      });

    const activePort = await listenOnPort(PORT);
    console.log(`✓ Server running on http://localhost:${activePort}`);
    console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await closeDB();
  process.exit(0);
});

startServer();
