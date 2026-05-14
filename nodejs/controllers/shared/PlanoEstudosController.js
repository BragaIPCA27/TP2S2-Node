import { PlanoEstudos } from '../../models/PlanoEstudos.js';
import { Curso } from '../../models/Curso.js';
import { getCollection } from '../../config/database.js';
import { User } from '../../models/User.js';

function normalizeSemestre(value) {
  return Number(value) === 2 ? 2 : 1;
}

function toComparableDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeErrorMessage(error) {
  if (!error) return null;
  if (error === 'already_exists') return 'Este vínculo já existe.';
  return String(error).replace(/\+/g, ' ');
}

function normalizeSuccessMessage(success) {
  if (!success) return null;
  if (success === 'added') return 'Vínculo adicionado com sucesso.';
  return String(success).replace(/\+/g, ' ');
}

function buildGroupedPlano(planos = []) {
  const cursosMap = new Map();

  planos.forEach((plano) => {
    const cursoId = String(plano.curso_id ?? '');
    if (!cursoId) return;

    const cursoNome = String(plano.curso_nome || '');
    const disciplinaNome = String(plano.disciplina_nome || '');
    const semestre = normalizeSemestre(plano.semestre);
    const submetidoPor = String(plano.submetido_por || '-');
    const submetidoEmRaw = plano.submetido_em || null;
    const submetidoEmDate = toComparableDate(submetidoEmRaw);

    if (!cursosMap.has(cursoId)) {
      cursosMap.set(cursoId, {
        curso_id: plano.curso_id,
        curso: cursoNome,
        curso_nome_lower: cursoNome.toLowerCase(),
        submetido_por: submetidoPor,
        submetido_em: submetidoEmRaw,
        latest_submetido_em: submetidoEmDate,
        semestres: {
          1: [],
          2: [],
        },
      });
    }

    const cursoData = cursosMap.get(cursoId);
    if (submetidoEmDate && (!cursoData.latest_submetido_em || submetidoEmDate > cursoData.latest_submetido_em)) {
      cursoData.latest_submetido_em = submetidoEmDate;
      cursoData.submetido_em = submetidoEmRaw;
      cursoData.submetido_por = submetidoPor;
    }

    cursoData.semestres[semestre].push({
      curso_id: plano.curso_id,
      disciplina_id: plano.disciplina_id,
      disciplina: disciplinaNome,
      disciplina_lower: disciplinaNome.toLowerCase(),
      semestre,
      submetido_por: submetidoPor,
      submetido_em: submetidoEmRaw,
    });
  });

  const cursos = Array.from(cursosMap.values()).sort((a, b) => a.curso.localeCompare(b.curso, 'pt'));
  cursos.forEach((curso) => {
    curso.semestres[1].sort((a, b) => a.disciplina.localeCompare(b.disciplina, 'pt'));
    curso.semestres[2].sort((a, b) => a.disciplina.localeCompare(b.disciplina, 'pt'));
  });

  return cursos;
}

function buildFilterLists(planos = []) {
  const cursosMap = new Map();
  const disciplinasMap = new Map();

  planos.forEach((plano) => {
    if (!cursosMap.has(String(plano.curso_id))) {
      cursosMap.set(String(plano.curso_id), { _id: plano.curso_id, nome: String(plano.curso_nome || '') });
    }
    if (!disciplinasMap.has(String(plano.disciplina_id))) {
      disciplinasMap.set(String(plano.disciplina_id), { _id: plano.disciplina_id, nome: String(plano.disciplina_nome || '') });
    }
  });

  const cursosList = Array.from(cursosMap.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  const discList = Array.from(disciplinasMap.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  return { cursosList, discList };
}

export class PlanoEstudosController {
  static async list(req, res) {
    try {
      const user = req.session.user;
      let planos = [];
      let cursosList = [];
      let discList = [];
      let userPerfil = null;

      if (user.grupo === 'GESTOR') {
        planos = await PlanoEstudos.findAll();
        cursosList = await Curso.findAll();
        discList = await getCollection('disciplinas').find({}).sort({ nome: 1 }).toArray();
        userPerfil = await getCollection('admin_perfis').findOne({ login: user.login });
      } else {
        planos = await PlanoEstudos.findByAluno(user.login);
        const filters = buildFilterLists(planos);
        cursosList = filters.cursosList;
        discList = filters.discList;
        userPerfil = await User.getProfile(user.login);
      }

      const planosAgrupados = buildGroupedPlano(planos);

      res.render('plano_estudos', {
        planos,
        planosAgrupados,
        cursosList,
        discList,
        user,
        userPerfil,
        error: normalizeErrorMessage(req.query.error),
        success: normalizeSuccessMessage(req.query.success),
      });
    } catch (error) {
      console.error('Error listing plano estudos:', error);
      res.render('plano_estudos', {
        planos: [],
        planosAgrupados: [],
        cursosList: [],
        discList: [],
        user: req.session.user,
        userPerfil: null,
        error: 'Erro ao carregar plano de estudos',
        success: null,
      });
    }
  }

  static async create(req, res) {
    try {
      const { curso_id, disciplina_id, semestre } = req.body;

      if (!curso_id || !disciplina_id || !semestre) {
        return res.redirect('/plano_estudos?error=Todos+os+campos+são+obrigatórios');
      }

      const inserted = await PlanoEstudos.create({
        curso_id,
        disciplina_id,
        semestre,
        submetido_por: req.session.user.login
      });

      if (!inserted) {
        return res.redirect('/plano_estudos?error=already_exists');
      }

      res.redirect('/plano_estudos?success=added');
    } catch (error) {
      console.error('Error creating plano_estudos:', error);
      res.redirect('/plano_estudos?error=Erro+ao+adicionar');
    }
  }

  static async delete(req, res) {
    try {
      const { curso_id, disciplina_id } = req.query;

      if (!curso_id || !disciplina_id) {
        return res.redirect('/plano_estudos?error=Faltam+dados+para+remover');
      }

      await PlanoEstudos.delete(curso_id, disciplina_id);
      res.redirect('/plano_estudos?success=Removido+com+sucesso');
    } catch (error) {
      console.error('Error deleting plano_estudos:', error);
      res.redirect('/plano_estudos?error=Erro+ao+remover');
    }
  }
}
