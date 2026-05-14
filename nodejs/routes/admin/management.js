import express from 'express';
import { ObjectId } from 'mongodb';

import { getDB } from '../../config/database.js';
import { Notificacao } from '../../models/Notificacao.js';
import { md5, normalizeGroup } from '../../utils/helpers.js';
import { requireLogin } from '../../middleware/shared/auth.js';
import { ROLES } from '../../constants/roles.js';

const router = express.Router();
const hasAdminAccess = (req) => {
  const role = normalizeGroup(req.session?.user?.grupo || req.session?.user?.grupo_nome);
  return role === ROLES.GESTOR;
};

router.get('/admin/cursos', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const [cursos, adminPerfis] = await Promise.all([
      db.collection('cursos').find({}).sort({ nome: 1 }).toArray(),
      db.collection('admin_perfis').find({}).toArray(),
    ]);

    let editCurso = null;
    const editCursoId = req.query.edit_curso;
    if (editCursoId) {
      editCurso = cursos.find((c) => String(c._id) === String(editCursoId)) || null;
    }

    let error = null;
    let success = null;
    if (req.query.error === 'already_exists') error = 'Este curso já existe.';
    else if (req.query.error === 'empty') error = 'O nome do curso não pode estar vazio.';
    else if (req.query.error) error = req.query.error;
    if (req.query.success === 'added') success = 'Curso adicionado com sucesso.';
    else if (req.query.success === 'edited') success = 'Curso atualizado com sucesso.';
    else if (req.query.success) success = req.query.success;

    const adminPerfilMap = new Map(adminPerfis.map((perfil) => [String(perfil.login), perfil]));
    const adminPerfilSidebar = adminPerfilMap.get(String(req.session.user.login)) || {};

    res.render('admin-cursos', {
      cursos,
      user: req.session.user,
      adminPerfilSidebar,
      tipoUtilizador: 'Gestor',
      editCurso,
      error,
      success,
    });
  } catch (err) {
    console.error('Error loading cursos:', err);
    res.render('admin-cursos', {
      cursos: [],
      user: req.session.user,
      adminPerfilSidebar: {},
      tipoUtilizador: 'Gestor',
      editCurso: null,
      error: 'Erro ao carregar cursos',
      success: null,
    });
  }
});

router.get('/admin/disciplinas', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const [disciplinas, adminPerfis] = await Promise.all([
      db.collection('disciplinas').find({}).toArray(),
      db.collection('admin_perfis').find({}).toArray(),
    ]);

    let editDisciplina = null;
    const editDisciplinaId = req.query.edit_disciplina;
    if (editDisciplinaId) {
      editDisciplina = disciplinas.find((d) => String(d._id) === String(editDisciplinaId)) || null;
    }

    let error = null;
    let success = null;
    if (req.query.error === 'already_exists') error = 'Esta disciplina já existe.';
    else if (req.query.error === 'empty') error = 'O nome da disciplina não pode estar vazio.';
    else if (req.query.error) error = req.query.error;
    if (req.query.success === 'added') success = 'Disciplina adicionada com sucesso.';
    else if (req.query.success === 'edited') success = 'Disciplina atualizada com sucesso.';
    else if (req.query.success) success = req.query.success;

    const adminPerfilMap = new Map(adminPerfis.map((perfil) => [String(perfil.login), perfil]));
    const adminPerfilSidebar = adminPerfilMap.get(String(req.session.user.login)) || {};

    res.render('admin-disciplinas', {
      disciplinas,
      user: req.session.user,
      adminPerfilSidebar,
      tipoUtilizador: 'Gestor',
      error,
      success,
      editDisciplina,
    });
  } catch (err) {
    console.error('Error loading disciplinas:', err);
    res.render('admin-disciplinas', {
      disciplinas: [],
      user: req.session.user,
      adminPerfilSidebar: {},
      tipoUtilizador: 'Gestor',
      error: 'Erro ao carregar disciplinas',
      success: null,
      editDisciplina: null,
    });
  }
});

router.post('/admin/cursos', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const { nome, descricao } = req.body;

    if (!nome) {
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(400).json({ success: false, message: 'Nome é obrigatório' });
      }
      return res.redirect('/admin/cursos?error=Nome+é+obrigatório');
    }

    const db = getDB();
    const lastCurso = await db.collection('cursos').find({}).sort({ _id: -1 }).limit(1).toArray();
    const nextId = lastCurso.length > 0 ? lastCurso[0]._id + 1 : 1;

    const resultado = await db.collection('cursos').insertOne({
      _id: nextId,
      nome,
      descricao: descricao || '',
      submetido_por: req.session.user.login,
      submetido_em: new Date(),
      created_at: new Date(),
    });

    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.json({ success: true, message: 'Curso criado com sucesso', id: resultado.insertedId });
    }
    res.redirect('/admin/cursos?success=added');
  } catch (error) {
    console.error('Error creating curso:', error);
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.status(500).json({ success: false, message: error.message });
    }
    res.redirect('/admin/cursos?error=' + encodeURIComponent(error.message));
  }
});

router.post('/admin/cursos/:id/edit', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const { nome, descricao } = req.body;
    if (!nome) {
      return res.redirect('/admin/cursos?error=empty');
    }
    const db = getDB();
    const id = parseInt(req.params.id) || req.params.id;
    await db.collection('cursos').updateOne(
      { _id: id },
      { $set: { nome, descricao: descricao || '', updated_at: new Date() } }
    );
    res.redirect('/admin/cursos?success=edited');
  } catch (error) {
    console.error('Error editing curso:', error);
    res.redirect('/admin/cursos?error=' + encodeURIComponent(error.message));
  }
});

router.delete('/admin/cursos/:id', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const db = getDB();

    const result = await db.collection('cursos').deleteOne({ _id: parseInt(req.params.id) });
    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Curso não encontrado' });
    }

    res.json({ success: true, message: 'Curso apagado com sucesso' });
  } catch (error) {
    console.error('Error deleting curso:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/cursos/:id/delete', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const rawId = req.params.id;
    const numericId = Number(rawId);
    const deleteFilter = Number.isInteger(numericId) && String(numericId) === String(rawId)
      ? { _id: numericId }
      : { _id: rawId };

    const result = await db.collection('cursos').deleteOne(deleteFilter);
    if (result.deletedCount === 0) {
      return res.redirect('/admin/cursos?error=Curso+não+encontrado');
    }

    return res.redirect('/admin/cursos?success=deleted');
  } catch (error) {
    console.error('Error deleting curso:', error);
    return res.redirect('/admin/cursos?error=' + encodeURIComponent(error.message));
  }
});

router.post('/admin/disciplinas', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const { nome, descricao } = req.body;

    if (!nome) {
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(400).json({ success: false, message: 'Nome é obrigatório' });
      }
      return res.redirect('/admin/disciplinas?error=Nome+é+obrigatório');
    }

    const db = getDB();
    const lastDisciplina = await db.collection('disciplinas').find({}).sort({ _id: -1 }).limit(1).toArray();
    const nextId = lastDisciplina.length > 0 ? lastDisciplina[0]._id + 1 : 1;

    const resultado = await db.collection('disciplinas').insertOne({
      _id: nextId,
      nome,
      descricao: descricao || '',
      criada_por: req.session.user.login,
      criada_em: new Date(),
    });

    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.json({ success: true, message: 'Disciplina criada com sucesso', id: resultado.insertedId });
    }
    res.redirect('/admin/disciplinas?success=Disciplina+criada+com+sucesso');
  } catch (error) {
    console.error('Error creating disciplina:', error);
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.status(500).json({ success: false, message: error.message });
    }
    res.redirect('/admin/disciplinas?error=' + encodeURIComponent(error.message));
  }
});

router.post('/admin/disciplinas/:id/edit', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }

  try {
    const { nome, descricao } = req.body;
    if (!nome) {
      return res.redirect('/admin/disciplinas?error=empty');
    }

    const db = getDB();
    const id = parseInt(req.params.id, 10) || req.params.id;
    await db.collection('disciplinas').updateOne(
      { _id: id },
      { $set: { nome, descricao: descricao || '', updated_at: new Date() } }
    );

    res.redirect('/admin/disciplinas?success=edited');
  } catch (error) {
    console.error('Error editing disciplina:', error);
    res.redirect('/admin/disciplinas?error=' + encodeURIComponent(error.message));
  }
});

router.delete('/admin/disciplinas/:id', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const db = getDB();
    const result = await db.collection('disciplinas').deleteOne({ _id: parseInt(req.params.id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ success: false, message: 'Disciplina não encontrada' });
    }

    res.json({ success: true, message: 'Disciplina apagada com sucesso' });
  } catch (error) {
    console.error('Error deleting disciplina:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/admin/matriculas', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const matriculasPendentes = await db.collection('matriculas').find({ status: 'PENDING' }).toArray();
    const todasMatriculas = await db.collection('matriculas').find({}).toArray();
    const cursos = await db.collection('cursos').find({}).toArray();
    const adminPerfis = await db.collection('admin_perfis').find({}).toArray();

    const cursoMap = {};
    cursos.forEach((curso) => {
      cursoMap[curso._id] = curso.nome;
    });

    matriculasPendentes.forEach((matricula) => {
      matricula.curso_nome = cursoMap[matricula.curso_id] || '';
    });

    todasMatriculas.forEach((matricula) => {
      matricula.curso_nome = cursoMap[matricula.curso_id] || '';
    });

    const adminPerfilMap = new Map(adminPerfis.map((perfil) => [String(perfil.login), perfil]));
    const adminPerfilSidebar = adminPerfilMap.get(String(req.session.user.login)) || {};

    res.render('admin-matriculas', {
      matriculasPendentes,
      todasMatriculas,
      cursosDisponiveis: cursos,
      user: req.session.user,
      adminPerfilSidebar,
      tipoUtilizador: 'Gestor',
      error: null,
      success: null,
    });
  } catch (error) {
    console.error('Error loading admin matriculas:', error);
    const db = getDB();
    const cursos = await db.collection('cursos').find({}).toArray();
    res.render('admin-matriculas', {
      matriculasPendentes: [],
      todasMatriculas: [],
      cursosDisponiveis: cursos,
      user: req.session.user,
      adminPerfilSidebar: {},
      tipoUtilizador: 'Gestor',
      error: 'Erro ao carregar matrículas',
      success: null,
    });
  }
});

router.post('/admin/matriculas/:id/approve', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const db = getDB();
    const result = await db.collection('matriculas').updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          status: 'APPROVED',
          approved_by: req.session.user.login,
          approved_at: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({ success: false, message: 'Matrícula não encontrada' });
    }

    res.json({ success: true, message: 'Matrícula aprovada com sucesso' });
  } catch (error) {
    console.error('Error approving matricula:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/admin/matriculas/:id/reject', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).json({ success: false, message: 'Acesso negado' });
  }
  try {
    const db = getDB();
    const result = await db.collection('matriculas').updateOne(
      { _id: new ObjectId(req.params.id) },
      {
        $set: {
          status: 'REJECTED',
          approved_by: req.session.user.login,
          approved_at: new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({ success: false, message: 'Matrícula não encontrada' });
    }

    res.json({ success: true, message: 'Matrícula rejeitada com sucesso' });
  } catch (error) {
    console.error('Error rejecting matricula:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/alunos_admin', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const adminLogin = req.session.user.login;

    const userAction = String(req.body.user_action || '').trim();
    const targetLogin = String(req.body.login || '').trim();
    if (targetLogin && ['approve', 'reject', 'delete'].includes(userAction)) {
      if (userAction === 'delete') {
        if (targetLogin === adminLogin) {
          return res.redirect('/alunos_admin?ok=user_self_blocked');
        }

        const targetUser = await db.collection('users').findOne({ login: targetLogin });
        if (!targetUser) {
          return res.redirect('/alunos_admin?ok=user_deleted');
        }

        if (normalizeGroup(targetUser.grupo) === ROLES.GESTOR) {
          return res.redirect('/alunos_admin?ok=user_admin_blocked');
        }

        await db.collection('users').deleteOne({ login: targetLogin });
        return res.redirect('/alunos_admin?ok=user_deleted');
      }

      const newStatus = userAction === 'approve' ? 'APPROVED' : 'REJECTED';
      await db.collection('users').updateOne(
        { login: targetLogin },
        {
          $set: {
            approval_status: newStatus,
            approved_by: adminLogin,
            approved_at: new Date(),
          },
        }
      );

      const mensagemConta = newStatus === 'APPROVED'
        ? 'A tua conta foi aprovada pelos serviços académicos. Bem-vindo a plataforma do IPCA.'
        : 'O teu pedido de conta foi recusado pelos serviços académicos.';
      await Notificacao.create(targetLogin, mensagemConta);

      return res.redirect('/alunos_admin?ok=user');
    }

    const perfilAction = String(req.body.perfil_action || '').trim();
    const perfilLogin = String(req.body.login || '').trim();
    if (perfilLogin && ['approve', 'reject'].includes(perfilAction)) {
      const obsNome = String(req.body.obs_nome || '').trim();
      const obsTelefone = String(req.body.obs_telefone || '').trim();
      const obsMorada = String(req.body.obs_morada || '').trim();
      const obsFoto = String(req.body.obs_foto || '').trim();
      const obsRejeicao = String(req.body.obs_rejeicao || '').trim();

      if (perfilAction === 'reject' && !obsRejeicao) {
        return res.redirect('/alunos_admin?error=Ao+recusar,+deves+preencher+a+observação+de+recusa.');
      }

      const pedido = await db.collection('perfil_pedidos').findOne({ login: perfilLogin, status: 'PENDING' });
      if (pedido) {
        const targetUser = await db.collection('users').findOne({ login: perfilLogin });
        const atual = targetUser?.perfil || {};

        const nomeAtual = String(atual.nome || '');
        const telAtual = String(atual.telefone || '');
        const moradaAtual = String(atual.morada || '');
        const fotoAtual = String(atual.foto_path || '');

        const nomeNovo = String(pedido.nome || '');
        const telNovo = String(pedido.telefone || '');
        const moradaNova = String(pedido.morada || '');
        const fotoNova = String(pedido.foto_path || '');

        const nomeMudou = nomeNovo !== nomeAtual;
        const telefoneMudou = telNovo !== telAtual;
        const moradaMudou = moradaNova !== moradaAtual;
        const fotoMudou = fotoNova !== fotoAtual;

        const aprovarNome = !!req.body.aprovar_nome && nomeMudou;
        const aprovarTelefone = !!req.body.aprovar_telefone && telefoneMudou;
        const aprovarMorada = !!req.body.aprovar_morada && moradaMudou;
        const aprovarFoto = !!req.body.aprovar_foto && fotoMudou;

        if (perfilAction === 'approve') {
          const haAlteracoes = nomeMudou || telefoneMudou || moradaMudou || fotoMudou;
          const haAprovacao = aprovarNome || aprovarTelefone || aprovarMorada || aprovarFoto;
          if (haAlteracoes && !haAprovacao) {
            return res.redirect('/alunos_admin?error=Seleciona+pelo+menos+um+campo+para+aprovar.');
          }

          const perfilFinal = {
            ...atual,
            nome: aprovarNome ? nomeNovo : nomeAtual,
            email: String(pedido.email || atual.email || ''),
            telefone: aprovarTelefone ? telNovo : telAtual,
            morada: aprovarMorada ? moradaNova : moradaAtual,
            foto_path: aprovarFoto ? (fotoNova || null) : (fotoAtual || null),
          };

          await db.collection('users').updateOne(
            { login: perfilLogin },
            { $set: { perfil: perfilFinal, updated_at: new Date() } }
          );

          const aprovouTodos = (!nomeMudou || aprovarNome)
            && (!telefoneMudou || aprovarTelefone)
            && (!moradaMudou || aprovarMorada)
            && (!fotoMudou || aprovarFoto);

          await db.collection('perfil_pedidos').updateOne(
            { login: perfilLogin },
            {
              $set: {
                status: 'APPROVED',
                reviewed_by: adminLogin,
                reviewed_at: new Date(),
                obs_nome: obsNome,
                obs_telefone: obsTelefone,
                obs_morada: obsMorada,
                obs_foto: obsFoto,
                obs_rejeicao: null,
              },
            }
          );

          const mensagemPerfil = aprovouTodos
            ? 'O teu pedido de alteração de perfil foi aprovado pelos serviços académicos.'
            : 'O teu pedido de alteração de perfil foi aprovado parcialmente pelos serviços académicos.';
          await Notificacao.create(perfilLogin, mensagemPerfil);

          return res.redirect(aprovouTodos ? '/alunos_admin?ok=perfil' : '/alunos_admin?ok=perfil_parcial');
        }

        await db.collection('perfil_pedidos').updateOne(
          { login: perfilLogin },
          {
            $set: {
              status: 'REJECTED',
              reviewed_by: adminLogin,
              reviewed_at: new Date(),
              obs_nome: obsNome,
              obs_telefone: obsTelefone,
              obs_morada: obsMorada,
              obs_foto: obsFoto,
              obs_rejeicao: obsRejeicao,
            },
          }
        );

        const mensagemPerfil = obsRejeicao
          ? `O teu pedido de alteração de perfil foi recusado pelos serviços académicos. Motivo: ${obsRejeicao}`
          : 'O teu pedido de alteração de perfil foi recusado pelos serviços académicos.';
        await Notificacao.create(perfilLogin, mensagemPerfil);

        return res.redirect('/alunos_admin?ok=perfil_recusado');
      }
    }

    const funcCursosAction = String(req.body.func_cursos_action || '').trim();
    const funcLogin = String(req.body.login || '').trim();
    if (funcCursosAction === 'guardar' && funcLogin) {
      const targetUser = await db.collection('users').findOne({ login: funcLogin });
      if (normalizeGroup(targetUser?.grupo) !== ROLES.FUNCIONARIO) {
        return res.redirect('/alunos_admin?error=Só+é+possível+associar+cursos+a+utilizadores+do+tipo+funcionário.');
      }

      const cursoIdsRaw = Array.isArray(req.body.curso_ids)
        ? req.body.curso_ids
        : (req.body.curso_ids ? [req.body.curso_ids] : []);
      const cursoIds = [...new Set(cursoIdsRaw.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];

      await db.collection('funcionario_cursos').deleteMany({ funcionario_login: funcLogin });
      if (cursoIds.length > 0) {
        const docs = cursoIds.map((cursoId) => ({
          funcionario_login: funcLogin,
          curso_id: cursoId,
          assigned_by: adminLogin,
          assigned_at: new Date(),
        }));
        await db.collection('funcionario_cursos').insertMany(docs);
      }

      return res.redirect('/alunos_admin?ok=func_cursos');
    }

    const pedidoAction = String(req.body.func_curso_pedido_action || '').trim();
    const pedidoId = Number(req.body.pedido_id || 0);
    if (pedidoId > 0 && ['aprovar', 'rejeitar'].includes(pedidoAction)) {
      const pedido = await db.collection('funcionario_curso_pedidos').findOne({ id: pedidoId });
      if (pedido) {
        const funcionarioLogin = String(pedido.funcionario_login || '');
        const cursoId = Number(pedido.curso_id || 0);
        if (pedidoAction === 'aprovar') {
          await db.collection('funcionario_cursos').updateOne(
            { funcionario_login: funcionarioLogin, curso_id: cursoId },
            {
              $set: {
                assigned_by: adminLogin,
                assigned_at: new Date(),
              },
            },
            { upsert: true }
          );

          await db.collection('funcionario_curso_pedidos').updateOne(
            { id: pedidoId },
            { $set: { status: 'APPROVED', revisado_por: adminLogin, revisado_em: new Date() } }
          );

          const curso = await db.collection('cursos').findOne({ _id: cursoId });
          const nomeCurso = String(curso?.nome || 'Desconhecido');
          await Notificacao.create(funcionarioLogin, `Seu pedido para o curso ${nomeCurso} foi aprovado.`);
          return res.redirect('/alunos_admin?ok=func_curso_pedido_aprovado');
        }

        const motivo = String(req.body.motivo_rejeicao || '').trim();
        await db.collection('funcionario_curso_pedidos').updateOne(
          { id: pedidoId },
          {
            $set: {
              status: 'REJECTED',
              revisado_por: adminLogin,
              revisado_em: new Date(),
              motivo_rejeicao: motivo,
            },
          }
        );
        return res.redirect('/alunos_admin?ok=func_curso_pedido_recusado');
      }
    }

    return res.redirect('/alunos_admin');
  } catch (error) {
    console.error('Error handling alunos_admin action:', error);
    return res.redirect('/alunos_admin?error=Erro+ao+processar+ação');
  }
});

router.get('/alunos_admin', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const q = String(req.query.q || '').trim().toLowerCase();
    const cursoFiltro = String(req.query.curso_id || '').trim();
    const openLogin = String(req.query.open_login || '').trim().toLowerCase();
    const okCode = String(req.query.ok || '').trim();
    const errorQuery = String(req.query.error || '').trim();

    let error = null;
    let success = null;
    if (errorQuery) {
      error = errorQuery.replace(/\+/g, ' ');
    } else if (okCode === 'user_self_blocked') {
      error = 'Nao podes remover a tua propria conta.';
    } else if (okCode === 'user_admin_blocked') {
      error = 'Nao e permitido remover contas de gestores.';
    } else if (okCode === 'user') {
      success = 'Estado da conta atualizado com sucesso.';
    } else if (okCode === 'user_deleted') {
      success = 'Conta removida com sucesso.';
    } else if (okCode === 'perfil') {
      success = 'Pedido de alteracao de perfil aprovado com sucesso.';
    } else if (okCode === 'perfil_parcial') {
      success = 'Pedido aprovado parcialmente. Apenas os campos selecionados foram aplicados.';
    } else if (okCode === 'perfil_recusado') {
      success = 'Pedido de alteracao de perfil recusado.';
    } else if (okCode === 'func_cursos') {
      success = 'Cursos do funcionario atualizados com sucesso.';
    } else if (okCode === 'func_curso_pedido_aprovado') {
      success = 'Pedido de acesso a curso aprovado com sucesso.';
    } else if (okCode === 'func_curso_pedido_recusado') {
      success = 'Pedido de acesso a curso recusado.';
    }

    const [users, adminPerfis, cursosDisponiveis, funcionarioCursos, pedidosCursosPendentes, perfilPedidos] = await Promise.all([
      db.collection('users').find({}).sort({ login: 1 }).toArray(),
      db.collection('admin_perfis').find({}).toArray(),
      db.collection('cursos').find({}).sort({ nome: 1 }).toArray(),
      db.collection('funcionario_cursos').find({}).toArray(),
      db.collection('funcionario_curso_pedidos').find({ status: 'PENDING' }).sort({ solicitado_em: 1 }).toArray(),
      db.collection('perfil_pedidos').find({}).sort({ requested_at: -1 }).toArray(),
    ]);

    const adminPerfilMap = new Map(adminPerfis.map((perfil) => [String(perfil.login), perfil]));
    const funcionarioCursosMap = new Map();
    funcionarioCursos.forEach((item) => {
      const key = String(item.funcionario_login);
      const list = funcionarioCursosMap.get(key) || [];
      list.push(Number(item.curso_id));
      funcionarioCursosMap.set(key, list);
    });

    const perfilPedidoMap = new Map();
    perfilPedidos.forEach((pedido) => {
      const key = String(pedido.login);
      if (!perfilPedidoMap.has(key)) {
        perfilPedidoMap.set(key, pedido);
      }
    });

    let usersView = users.map((userDoc) => {
      const perfil = userDoc.perfil || adminPerfilMap.get(String(userDoc.login)) || {};
      const latestPedido = perfilPedidoMap.get(String(userDoc.login)) || null;
      const cursoIds = funcionarioCursosMap.get(String(userDoc.login)) || [];
      const cursosFuncionario = cursosDisponiveis.filter((curso) => cursoIds.includes(Number(curso._id)));

      return {
        login: userDoc.login,
        grupo: normalizeGroup(userDoc.grupo),
        approval_status: userDoc.approval_status || 'APPROVED',
        conta_approved_by: userDoc.approved_by || null,
        conta_approved_at: userDoc.approved_at || null,
        created_at: userDoc.created_at || null,
        perfil,
        foto_atual: perfil?.foto_path || '',
        perfil_status: latestPedido ? (latestPedido.status || 'PENDING') : '',
        pedido_nome: latestPedido?.nome || '',
        pedido_email: latestPedido?.email || '',
        pedido_telefone: latestPedido?.telefone || '',
        pedido_morada: latestPedido?.morada || '',
        pedido_foto: latestPedido?.foto_path || '',
        perfil_reviewed_by: latestPedido?.reviewed_by || userDoc.approved_by || null,
        perfil_reviewed_at: latestPedido?.reviewed_at || userDoc.approved_at || null,
        perfil_created_at: latestPedido?.requested_at || perfil?.updated_at || userDoc.approved_at || null,
        obs_nome: latestPedido?.obs_nome || '',
        obs_telefone: latestPedido?.obs_telefone || '',
        obs_morada: latestPedido?.obs_morada || '',
        obs_foto: latestPedido?.obs_foto || '',
        obs_rejeicao: latestPedido?.obs_rejeicao || '',
        cursosFuncionario,
        cursoIds,
      };
    });

    if (q) {
      usersView = usersView.filter((item) => {
        const haystack = [item.login, item.perfil.nome, item.perfil.email, item.perfil.telefone, item.perfil.morada]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }

    if (cursoFiltro) {
      usersView = usersView.filter((item) => {
        const ids = item.cursosFuncionario.map((curso) => String(curso._id));
        return ids.includes(cursoFiltro);
      });
    }

    const adminPerfilSidebar = adminPerfilMap.get(String(req.session.user.login)) || {};

    res.render('users', {
      users: usersView,
      user: req.session.user,
      error,
      success,
      q,
      openLogin,
      cursoFiltro,
      cursosDisponiveis,
      pedidosCursosPendentes,
      adminPerfilSidebar,
      tipoUtilizador: 'Gestor',
    });
  } catch (error) {
    console.error('Error loading users:', error);
    res.render('users', {
      users: [],
      user: req.session.user,
      error: 'Erro ao carregar utilizadores',
      success: null,
      q: '',
      openLogin: '',
      cursoFiltro: '',
      cursosDisponiveis: [],
      pedidosCursosPendentes: [],
      adminPerfilSidebar: {},
      tipoUtilizador: 'Gestor',
    });
  }
});

router.get('/admin/criar-admin', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const adminPerfis = await db.collection('admin_perfis').find({}).toArray();
    const adminPerfilMap = new Map(adminPerfis.map((perfil) => [String(perfil.login), perfil]));
    const adminPerfilSidebar = adminPerfilMap.get(String(req.session.user.login)) || {};

    res.render('admin-criar-admin', {
      user: req.session.user,
      adminPerfilSidebar,
      tipoUtilizador: 'Gestor',
      error: null,
      success: null,
      loginVal: '',
    });
  } catch (err) {
    console.error('Error in GET /admin/criar-admin:', err);
    res.render('admin-criar-admin', {
      user: req.session.user,
      adminPerfilSidebar: {},
      tipoUtilizador: 'Gestor',
      error: 'Erro ao carregar página',
      success: null,
      loginVal: '',
    });
  }
});

router.post('/admin/criar-admin', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas administradores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const novoLogin = String(req.body.login || '').trim();
    const pwd1 = String(req.body.pwd1 || '');
    const pwd2 = String(req.body.pwd2 || '');

    if (novoLogin === '' || pwd1 === '' || pwd2 === '') {
      return res.status(400).render('admin-criar-admin', {
        user: req.session.user,
        error: 'Preenche todos os campos.',
        success: null,
        loginVal: novoLogin,
      });
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(novoLogin)) {
      return res.status(400).render('admin-criar-admin', {
        user: req.session.user,
        error: 'Login inválido. Usa 3-20 caracteres: letras, números ou underscore (_).',
        success: null,
        loginVal: novoLogin,
      });
    }

    if (pwd1 !== pwd2) {
      return res.status(400).render('admin-criar-admin', {
        user: req.session.user,
        error: 'As passwords não coincidem.',
        success: null,
        loginVal: novoLogin,
      });
    }

    if (pwd1.length < 4) {
      return res.status(400).render('admin-criar-admin', {
        user: req.session.user,
        error: 'Password muito curta (mínimo 4).',
        success: null,
        loginVal: novoLogin,
      });
    }

    const db = getDB();
    const existingUser = await db.collection('users').findOne({ login: novoLogin });
    if (existingUser) {
      return res.status(400).render('admin-criar-admin', {
        user: req.session.user,
        error: 'Esse utilizador já existe.',
        success: null,
        loginVal: novoLogin,
      });
    }

    await db.collection('users').insertOne({
      login: novoLogin,
      pwd: md5(pwd1),
      grupo: ROLES.GESTOR,
      approval_status: 'APPROVED',
      approved_by: req.session.user.login,
      approved_at: new Date(),
      created_at: new Date(),
    });

    res.render('admin-criar-admin', {
      user: req.session.user,
      error: null,
      success: 'Conta gestor criada com sucesso.',
      loginVal: '',
    });
  } catch (error) {
    console.error('Error creating admin account:', error);
    res.status(500).render('admin-criar-admin', {
      user: req.session.user,
      error: 'Erro ao criar conta admin.',
      success: null,
      loginVal: String(req.body.login || ''),
    });
  }
});

export default router;