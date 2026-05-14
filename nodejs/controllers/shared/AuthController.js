import { User } from '../../models/User.js';
import { getDB } from '../../config/database.js';
import { md5 } from '../../utils/helpers.js';
import { ROLES, NORMALIZE_ROLE } from '../../constants/roles.js';

export class AuthController {
  static async login(req, res) {
    try {
      const { login, pwd } = req.body;

      if (!login || !pwd) {
        return res.status(400).render('login', {
          error: 'Preenche login e password.',
          success: null,
        });
      }

      const user = await User.authenticate(login, pwd);

      if (!user) {
        return res.status(401).render('login', {
          error: 'Credenciais inválidas.',
          success: null,
        });
      }

      const approvalStatus = (user.approval_status || 'APPROVED').toUpperCase();

      if (approvalStatus === 'PENDING') {
        return res.status(403).render('login', {
          error: 'A tua conta ainda aguarda aprovação dos serviços académicos.',
          success: null,
        });
      }

      if (approvalStatus === 'REJECTED') {
        return res.status(403).render('login', {
          error: 'A tua conta foi recusada. Contacta os serviços académicos.',
          success: null,
        });
      }

      const grupo = NORMALIZE_ROLE(user.grupo_nome || user.grupo);

      req.session.user = {
        login: user.login,
        grupo: grupo,
        grupo_nome: grupo,
      };

      res.redirect('/');
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).render('login', {
        error: 'Erro ao fazer login. Tenta novamente.',
        success: null,
      });
    }
  }

  static async registerForm(req, res) {
    try {
      const db = getDB();
      const cursosDisponiveis = await db.collection('cursos').find({}).sort({ nome: 1 }).toArray();
      res.render('registar', {
        error: null,
        success: null,
        cursosDisponiveis,
        tipoConta: ROLES.ALUNO,
        nomeAluno: '',
        apelidoAluno: '',
        emailAluno: '',
        telefoneAluno: '',
        moradaAluno: '',
        cursoAlunoId: 0,
        loginVal: '',
      });
    } catch (e) {
      res.render('registar', {
        error: null,
        success: null,
        cursosDisponiveis: [],
        tipoConta: ROLES.ALUNO,
        nomeAluno: '',
        apelidoAluno: '',
        emailAluno: '',
        telefoneAluno: '',
        moradaAluno: '',
        cursoAlunoId: 0,
        loginVal: '',
      });
    }
  }

  static async register(req, res) {
    const db = getDB();
    let cursosDisponiveis = [];
    try {
      cursosDisponiveis = await db.collection('cursos').find({}).sort({ nome: 1 }).toArray();
    } catch(e) {}

    const renderError = (error, body) => res.status(400).render('registar', {
      error,
      success: null,
      cursosDisponiveis,
      tipoConta: body.tipo_conta || ROLES.ALUNO,
      nomeAluno: body.nome_aluno || '',
      apelidoAluno: body.apelido_aluno || '',
      emailAluno: body.email_aluno || '',
      telefoneAluno: body.telefone_aluno || '',
      moradaAluno: body.morada_aluno || '',
      cursoAlunoId: parseInt(body.curso_aluno_id) || 0,
      loginVal: body.login || '',
    });

    try {
      const { login, pwd1, pwd2, tipo_conta } = req.body;
      const tipoConta = NORMALIZE_ROLE(tipo_conta || ROLES.ALUNO);
      const nomeAluno = (req.body.nome_aluno || '').trim();
      const apelidoAluno = (req.body.apelido_aluno || '').trim();
      const emailAluno = (req.body.email_aluno || '').trim();
      const telefoneAluno = (req.body.telefone_aluno || '').trim();
      const moradaAluno = (req.body.morada_aluno || '').trim();
      const cursoAlunoId = parseInt(req.body.curso_aluno_id) || 0;

      // Validations matching PHP exactly
      if (!login || !pwd1 || !pwd2 || !tipoConta) {
        return renderError('Preenche todos os campos.', req.body);
      }

      if (![ROLES.ALUNO, ROLES.FUNCIONARIO].includes(tipoConta)) {
        return renderError('Tipo de conta inválido.', req.body);
      }

      if (tipoConta === ROLES.ALUNO && (!nomeAluno || !apelidoAluno || !emailAluno || !telefoneAluno || !moradaAluno)) {
        return renderError('Para contas de aluno, nome, apelido, email, telemóvel e morada são obrigatórios.', req.body);
      }

      if (tipoConta === ROLES.ALUNO && cursoAlunoId <= 0) {
        return renderError('Para contas de aluno, seleciona o curso em que te queres inscrever.', req.body);
      }

      if (tipoConta === ROLES.ALUNO && emailAluno && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAluno)) {
        return renderError('Email inválido.', req.body);
      }

      if (!/^[a-zA-Z0-9_]{3,20}$/.test(login)) {
        return renderError('Login inválido. Usa 3-20 caracteres: letras, números ou underscore (_).', req.body);
      }

      if (pwd1 !== pwd2) {
        return renderError('As passwords não coincidem.', req.body);
      }

      if (pwd1.length < 4) {
        return renderError('Password muito curta (mínimo 4).', req.body);
      }

      // Check if user already exists
      const existingUser = await User.findByLogin(login);
      if (existingUser) {
        return renderError('Esse utilizador já existe.', req.body);
      }

      // Check if email already used (for ALUNO)
      if (tipoConta === ROLES.ALUNO) {
        const existingEmail = await db.collection('users').findOne({ 'perfil.email': emailAluno });
        if (existingEmail) {
          return renderError('Esse email já está registado noutro aluno.', req.body);
        }

        const existingPhone = await db.collection('users').findOne({ 'perfil.telefone': telefoneAluno });
        if (existingPhone) {
          return renderError('Esse telemóvel já está registado noutro aluno.', req.body);
        }
      }

      // Handle photo
      let fotoPath = null;
      const fotoCortada = (req.body.foto_aluno_cortada || '').trim();
      if (tipoConta === ROLES.ALUNO && fotoCortada) {
        // Save base64 photo
        try {
          fotoPath = await AuthController._saveBase64Photo(fotoCortada);
        } catch (photoErr) {
          return renderError(photoErr.message, req.body);
        }
      } else if (tipoConta === ROLES.ALUNO && req.file) {
        // Multer stored the uploaded file in `public/img/perfis` using our diskStorage filename.
        // Validate type and size to match PHP rules (JPG/PNG/WebP, <= 2MB)
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        const file = req.file;
        if (!file || !file.mimetype || !allowed.includes(file.mimetype)) {
          return renderError('Seleciona uma imagem valida em JPG, PNG ou WebP.', req.body);
        }
        if (file.size && file.size > 2 * 1024 * 1024) {
          return renderError('A fotografia nao pode ultrapassar 2MB.', req.body);
        }
        try {
          fotoPath = '/img/perfis/' + (req.file.filename || req.file.filename);
        } catch (e) {
          console.error('Error handling uploaded file:', e);
          return renderError('Erro ao guardar a fotografia de perfil.', req.body);
        }
      } else if (tipoConta === ROLES.ALUNO && (!req.file)) {
        // Photo required for ALUNO
        return renderError('Para concluir o registo de aluno, adiciona uma fotografia.', req.body);
      }

      // Create user
      const nomeCompleto = (nomeAluno + ' ' + apelidoAluno).trim();
      const userData = {
        login: login.trim(),
        pwd: md5(pwd1),
        grupo: tipoConta,
        approval_status: 'PENDING',
        created_at: new Date(),
        perfil: tipoConta === ROLES.ALUNO ? {
          nome: nomeCompleto,
          email: emailAluno,
          telefone: telefoneAluno,
          morada: moradaAluno,
          foto_path: fotoPath,
        } : {},
      };

      // Persist user
      const inserted = await db.collection('users').insertOne(userData);

      // Create matricula for ALUNO (if provided). If this fails, rollback created user and photo.
      if (tipoConta === ROLES.ALUNO && cursoAlunoId > 0) {
        try {
          await db.collection('matriculas').insertOne({
            login: login.trim(),
            curso_id: cursoAlunoId,
            status: 'PENDING',
            created_at: new Date(),
          });
        } catch (matErr) {
          // Attempt to remove created user and uploaded photo for consistency
          try { await db.collection('users').deleteOne({ login: login.trim() }); } catch (e) { console.error('Rollback: failed to remove user after matricula error', e); }
          if (fotoPath && fotoPath.startsWith('/img/perfis/')) {
            try {
              const { default: fs } = await import('fs');
              const { default: path } = await import('path');
              const filename = fotoPath.replace(/^\/+/, '').replace(/^img\/perfis\//, '');
              const full = path.join(process.cwd(), 'public', 'img', 'perfis', filename);
              if (fs.existsSync(full)) fs.unlinkSync(full);
            } catch (e) {
              console.error('Rollback: failed to remove uploaded photo', e);
            }
          }
          throw matErr;
        }
      }

      res.render('registar', {
        success: 'Conta criada com sucesso. Aguarda aprovação dos serviços académicos antes de fazer login.',
        error: null,
        cursosDisponiveis,
        tipoConta: ROLES.ALUNO,
        nomeAluno: '',
        apelidoAluno: '',
        emailAluno: '',
        telefoneAluno: '',
        moradaAluno: '',
        cursoAlunoId: 0,
        loginVal: '',
      });

    } catch (error) {
      console.error('Registration error:', error);
      if (error.code === 11000) {
        return renderError('Não foi possível criar a conta porque já existe um registo com esses dados.', req.body);
      }
      res.status(500).render('registar', {
        error: 'Erro ao criar conta. Tenta novamente.',
        success: null,
        cursosDisponiveis,
        tipoConta: req.body.tipo_conta || ROLES.ALUNO,
        nomeAluno: req.body.nome_aluno || '',
        apelidoAluno: req.body.apelido_aluno || '',
        emailAluno: req.body.email_aluno || '',
        telefoneAluno: req.body.telefone_aluno || '',
        moradaAluno: req.body.morada_aluno || '',
        cursoAlunoId: parseInt(req.body.curso_aluno_id) || 0,
        loginVal: body.login || '',
      });
    }
  }

  static async _saveBase64Photo(base64Data) {
    const { default: fs } = await import('fs');
    const { default: path } = await import('path');
    const { default: crypto } = await import('crypto');
    const { fileURLToPath } = await import('url');

    if (!base64Data.match(/^data:(image\/(jpeg|png|webp));base64,/)) {
      throw new Error('A imagem final é inválida.');
    }

    const base64Content = base64Data.substring(base64Data.indexOf(',') + 1);
    const buffer = Buffer.from(base64Content, 'base64');

    if (buffer.length > 2 * 1024 * 1024) {
      throw new Error('A fotografia final não pode ultrapassar 2MB.');
    }

    const mime = base64Data.match(/data:(image\/[a-z]+);/)[1];
    const extMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    const ext = extMap[mime] || 'jpg';

    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const dir = path.join(__dirname, '../../public/img/perfis');

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const nome = 'perfil_' + crypto.randomBytes(16).toString('hex') + '.' + ext;
    fs.writeFileSync(path.join(dir, nome), buffer);

    return '/img/perfis/' + nome;
  }

  static logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      res.redirect('/auth/login');
    });
  }
}
