import path from 'path';
import { promises as fs } from 'fs';
import { fileURLToPath } from 'url';

import { AuthController } from '../controllers/shared/AuthController.js';
import { Notificacao } from '../models/Notificacao.js';
import { User } from '../models/User.js';
import { getDB } from '../config/database.js';

async function countDocumentsSafe(db, collection, filter) {
  try {
    return await db.collection(collection).countDocuments(filter || {});
  } catch {
    return 0;
  }
}

export async function removeProfilePhoto(fotoPath) {
  if (!fotoPath) return;
  const cleanPath = String(fotoPath).replace(/^\/+/, '');
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const fullPath = path.join(__dirname, '..', 'public', cleanPath);
  try {
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing file or deletion errors for parity with PHP behavior.
  }
}

export async function saveProfilePhoto(base64Image, previousPath = null) {
  if (!base64Image || !/^data:image\//.test(base64Image)) {
    return previousPath;
  }

  if (previousPath) {
    await removeProfilePhoto(previousPath);
  }

  const savedPath = await AuthController._saveBase64Photo(base64Image);
  return savedPath || previousPath;
}

export async function renderPerfilAdminPage(req, res, flash = {}) {
  const db = getDB();
  const login = req.session.user.login;
  const perfil = await db.collection('admin_perfis').findOne({ login });
  const profile = {
    nome: perfil?.nome || req.session.user?.perfil?.nome || login,
    email: perfil?.email || '',
    telefone: perfil?.telefone || '',
    morada: perfil?.morada || '',
    foto_path: perfil?.foto_path || req.session.user?.perfil?.foto_path || null,
  };

  const [contasPendentes, pedidosPerfil, matriculasPendentes, cancelamentosPendentes] = await Promise.all([
    countDocumentsSafe(db, 'users', { approval_status: 'PENDING' }),
    countDocumentsSafe(db, 'perfil_pedidos', { status: 'PENDING' }),
    countDocumentsSafe(db, 'matriculas', { status: 'PENDING' }),
    countDocumentsSafe(db, 'matriculas', { status: 'CANCEL_PENDING' }),
  ]);

  return res.render('perfil_admin', {
    user: req.session.user,
    admin: req.session.user,
    perfilAdmin: profile,
    pendingContas: contasPendentes,
    pendingPerfis: pedidosPerfil,
    pendingMatriculas: matriculasPendentes,
    pendingCancelamentos: cancelamentosPendentes,
    erro: flash.erro || null,
    ok: flash.ok || null,
  });
}

export async function getUserProfileContext(req) {
  const db = getDB();
  const login = req.session.user.login;
  const userDoc = await db.collection('users').findOne({ login });
  const role = String(req.session.user.grupo || req.session.user.grupo_nome || '').trim().toUpperCase();

  const userPerfil = (role === ROLES.GESTOR)
    ? await db.collection('admin_perfis').findOne({ login })
    : await User.getProfile(login);

  const pedidoPerfil = await db.collection('perfil_pedidos').findOne({ login });

  let cursosMatriculados = [];
  let notasPautas = [];
  let cursosAssociadosFuncionario = [];

  if (role === ROLES.ALUNO) {
    const matriculas = await db.collection('matriculas').find({ login }).toArray();
    const cursos = await db.collection('cursos').find({}).toArray();
    const cursoMap = new Map(cursos.map((curso) => [String(curso._id), curso.nome]));

    cursosMatriculados = matriculas.map((matricula) => ({
      nome_curso: cursoMap.get(String(matricula.curso_id)) || 'Desconhecido',
      data_matricula: matricula.created_at || matricula.data_matricula,
      status: matricula.status,
    }));

    const pautaNotas = await db.collection('pauta_notas').find({ login }).toArray();
    const pautas = await db.collection('pautas').find({}).toArray();
    const pautaMap = new Map(pautas.map((pauta) => [String(pauta._id || pauta.pauta_id), pauta]));

    notasPautas = await Promise.all(pautaNotas.map(async (pautaNota) => {
      const pauta = pautaMap.get(String(pautaNota.pauta_id));
      const cursoNome = cursoMap.get(String(pauta?.curso_id)) || 'Desconhecido';
      const discNotas = await db.collection('pauta_notas_disciplinas').find({
        pauta_id: pautaNota.pauta_id,
        login,
      }).toArray();

      const disciplinas = await Promise.all(discNotas.map(async (discNota) => {
        const disciplina = await db.collection('disciplinas').findOne({ _id: discNota.disciplina_id });
        let notas = [];
        try {
          notas = typeof discNota.notas_json === 'string' ? JSON.parse(discNota.notas_json) : (discNota.notas_json || []);
        } catch {
          notas = [];
        }

        return {
          nome: disciplina?.nome || 'Desconhecida',
          notas: Array.isArray(notas) ? notas : [],
          media: discNota.media,
        };
      }));

      return {
        nome_curso: cursoNome,
        ano_letivo: pauta?.ano_letivo || '-',
        semestre: pauta?.semestre || 1,
        epoca: pauta?.epoca || 'Normal',
        nota_final: pautaNota.nota,
        obs_final: pautaNota.observacao,
        disciplinas,
      };
    }));
  } else if (role === 'FUNCIONARIO') {
    const funcionarioCursos = await db.collection('funcionario_cursos').find({ funcionario_login: login }).toArray();
    const cursos = await db.collection('cursos').find({}).toArray();
    const cursoMap = new Map(cursos.map((curso) => [String(curso._id), curso.nome]));

    cursosAssociadosFuncionario = funcionarioCursos.map((item) => ({
      curso_id: item.curso_id,
      nome_curso: cursoMap.get(String(item.curso_id)) || 'Desconhecido',
      assigned_at: item.assigned_at,
    }));
  }

  return { userDoc, userPerfil, pedidoPerfil, cursosMatriculados, notasPautas, cursosAssociadosFuncionario };
}