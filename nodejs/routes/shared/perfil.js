import express from 'express';

import { requireLogin, ensureAdminProfileComplete } from '../../middleware/shared/auth.js';
import { normalizeGroup } from '../../utils/helpers.js';
import { ROLES } from '../../constants/roles.js';
import { getDB } from '../../config/database.js';
import { User } from '../../models/User.js';
import { saveProfilePhoto } from '../../utils/profile.js';

const router = express.Router();

router.get('/perfil', requireLogin, ensureAdminProfileComplete, async (req, res) => {
  const db = getDB();
  const login = req.session.user.login;
  const userDoc = await db.collection('users').findOne({ login });
  const role = normalizeGroup(req.session.user.grupo || req.session.user.grupo_nome);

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
      const discNotas = await db.collection('pauta_notas_disciplinas').find({ pauta_id: pautaNota.pauta_id, login }).toArray();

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
  } else if (role === ROLES.FUNCIONARIO) {
    const funcionarioCursos = await db.collection('funcionario_cursos').find({ funcionario_login: login }).toArray();
    const cursos = await db.collection('cursos').find({}).toArray();
    const cursoMap = new Map(cursos.map((curso) => [String(curso._id), curso.nome]));

    cursosAssociadosFuncionario = funcionarioCursos.map((item) => ({
      curso_id: item.curso_id,
      nome_curso: cursoMap.get(String(item.curso_id)) || 'Desconhecido',
      assigned_at: item.assigned_at,
    }));
  }

  res.render('perfil', {
    user: req.session.user,
    userPerfil,
    pedidoPerfil,
    cursosMatriculados,
    notasPautas,
    cursosAssociadosFuncionario,
    approvalStatus: userDoc?.approval_status || null,
    erro: req.query.error ? String(req.query.error) : null,
    ok: req.query.success ? String(req.query.success) : null,
  });
});

router.post('/perfil', requireLogin, async (req, res) => {
  try {
    const db = getDB();
    const login = req.session.user.login;
    const role = normalizeGroup(req.session.user.grupo || req.session.user.grupo_nome);
    const currentProfile = (role === ROLES.GESTOR)
      ? await db.collection('admin_perfis').findOne({ login })
      : await User.getProfile(login);

    const nome = String(req.body.nome || '').trim();
    const telefone = String(req.body.telefone || '').trim();
    const morada = String(req.body.morada || '').trim();
    const email = String(currentProfile?.email || '').trim();
    const fotoCortada = String(req.body.foto_cortada || '').trim();

    if (!nome) {
      return res.redirect('/perfil?error=O+nome+é+obrigatório.');
    }

    if (!/\s+/.test(nome)) {
      return res.redirect('/perfil?error=Indique+nome+e+apelido.');
    }

    if (telefone && !/^[0-9+\-()\s]{6,20}$/.test(telefone)) {
      return res.redirect('/perfil?error=Telemóvel+inválido.');
    }

    let fotoPath = currentProfile?.foto_path || null;
    if (fotoCortada) {
      fotoPath = await saveProfilePhoto(fotoCortada, fotoPath);
    }

    if (role === ROLES.GESTOR) {
      await db.collection('admin_perfis').updateOne(
        { login },
        {
          $set: {
            nome,
            email: email || null,
            telefone: telefone || null,
            morada: morada || null,
            foto_path: fotoPath,
            updated_at: new Date(),
          },
        },
        { upsert: true }
      );

      return res.redirect('/perfil?success=Perfil+atualizado+com+sucesso');
    }

    await db.collection('perfil_pedidos').updateOne(
      { login },
      {
        $set: {
          login,
          nome,
          email: email || null,
          telefone: telefone || null,
          morada: morada || null,
          foto_path: fotoPath,
          status: 'PENDING',
          requested_at: new Date(),
          reviewed_by: null,
          reviewed_at: null,
          obs_nome: null,
          obs_telefone: null,
          obs_morada: null,
          obs_foto: null,
          obs_rejeicao: null,
        },
      },
      { upsert: true }
    );

    return res.redirect('/perfil?success=Pedido+de+alteração+enviado.+Aguarde+aprovação+do+administrador.');
  } catch (error) {
    console.error('Error updating profile request:', error);
    return res.redirect('/perfil?error=Erro+ao+atualizar+perfil.');
  }
});

export default router;