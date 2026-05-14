import express from 'express';

import { requireLogin } from '../../middleware/shared/auth.js';
import { normalizeGroup } from '../../utils/helpers.js';
import { Notificacao } from '../../models/Notificacao.js';
import { renderPerfilAdminPage, removeProfilePhoto, saveProfilePhoto } from '../../utils/profile.js';
import { getDB } from '../../config/database.js';
import { ROLES } from '../../constants/roles.js';

const router = express.Router();
const hasAdminAccess = (req) => {
  const role = normalizeGroup(req.session?.user?.grupo || req.session?.user?.grupo_nome);
  return role === ROLES.GESTOR;
};

router.get('/perfil_admin', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.redirect('/perfil');
  }

  return await renderPerfilAdminPage(req, res);
});

router.post('/perfil_admin', requireLogin, async (req, res) => {
  if (!hasAdminAccess(req)) {
    return res.status(403).render('error', {
      message: 'Acesso negado. Apenas gestores podem aceder.',
      user: req.session.user,
    });
  }

  try {
    const db = getDB();
    const login = req.session.user.login;
    const action = String(req.body.acao || '').trim();

    if (action === 'apagar_conta') {
      const totalAdmins = await db.collection('users').countDocuments({ grupo: ROLES.GESTOR });
      if (totalAdmins <= 1) {
        return await renderPerfilAdminPage(req, res, { erro: 'Não é possível apagar a única conta de gestor.' });
      }

      const otherAdmins = await db.collection('users').find({ grupo: ROLES.GESTOR, login: { $ne: login } }).toArray();
      for (const otherAdmin of otherAdmins) {
        await Notificacao.create(otherAdmin.login, `O gestor ${login} apagou a própria conta.`);
      }

      const perfilAdmin = await db.collection('admin_perfis').findOne({ login });
      if (perfilAdmin?.foto_path) {
        await removeProfilePhoto(perfilAdmin.foto_path);
      }

      await db.collection('admin_perfis').deleteOne({ login });
      await db.collection('users').deleteOne({ login });

      req.session.destroy(() => {
        res.redirect('/?conta_apagada=1');
      });
      return;
    }

    const nome = String(req.body.nome || '').trim();
    const email = String(req.body.email || '').trim();
    const telefone = String(req.body.telefone || '').trim();
    const morada = String(req.body.morada || '').trim();
    const fotoCortada = String(req.body.foto_cortada || '').trim();

    if (!nome) {
      return await renderPerfilAdminPage(req, res, { erro: 'O nome é obrigatório.' });
    }

    if (!/\s+/.test(nome)) {
      return await renderPerfilAdminPage(req, res, { erro: 'Indique nome e apelido.' });
    }

    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      return await renderPerfilAdminPage(req, res, { erro: 'Email inválido.' });
    }

    if (telefone && !/^[0-9+\-()\s]{6,20}$/.test(telefone)) {
      return await renderPerfilAdminPage(req, res, { erro: 'Telemóvel inválido.' });
    }

    const existingAdminPerfil = await db.collection('admin_perfis').findOne({ login });
    let fotoPath = existingAdminPerfil?.foto_path || null;
    if (fotoCortada) {
      fotoPath = await saveProfilePhoto(fotoCortada, fotoPath);
    }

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

    return res.redirect('/perfil_admin?success=Perfil+atualizado+com+sucesso');
  } catch (error) {
    console.error('Error updating admin perfil:', error);
    return await renderPerfilAdminPage(req, res, { erro: 'Erro ao atualizar perfil.' });
  }
});

export default router;