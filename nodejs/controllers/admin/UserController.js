import { User } from '../../models/User.js';

export class UserController {
  static async getProfile(req, res) {
    try {
      const { login } = req.params;
      const profile = await User.getProfile(login);

      if (!profile) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(profile);
    } catch (error) {
      console.error('Error getting profile:', error);
      res.status(500).json({ error: 'Failed to get profile' });
    }
  }

  static async updateProfile(req, res) {
    try {
      const { login } = req.params;
      const profileData = req.body;

      const success = await User.updateProfile(login, profileData);

      if (!success) {
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
          return res.status(404).json({ error: 'User not found' });
        }
        return res.redirect('/perfil?error=Utilizador+não+encontrado');
      }

      // Update session if it's the current user
      if (req.session.user && req.session.user.login === login) {
        req.session.user.perfil = { ...req.session.user.perfil, ...profileData };
      }

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json({ message: 'Profile updated successfully' });
      }
      res.redirect('/perfil?success=Perfil+atualizado+com+sucesso');
    } catch (error) {
      console.error('Error updating profile:', error);
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(500).json({ error: 'Failed to update profile' });
      }
      res.redirect('/perfil?error=Erro+ao+atualizar+perfil');
    }
  }

  static async listAll(req, res) {
    try {
      const users = await User.findAll();
      const q = String(req.query.q || '').trim().toLowerCase();
      
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json(users);
      }

      res.render('users', { 
        users,
        user: req.session.user,
        error: null,
        success: null,
        q: q,
        cursoFiltro: '',
        cursosDisponiveis: [],
        pedidosCursosPendentes: [],
        openLogin: '',
        adminPerfilSidebar: {},
        tipoUtilizador: 'Administrador',
      });
    } catch (error) {
      console.error('Error listing users:', error);
      res.render('users', { 
        users: [],
        user: req.session.user,
        error: 'Erro ao carregar utilizadores',
        success: null,
        q: '',
        cursoFiltro: '',
        cursosDisponiveis: [],
        pedidosCursosPendentes: [],
        openLogin: '',
        adminPerfilSidebar: {},
        tipoUtilizador: 'Administrador',
      });
    }
  }

  static async approveUser(req, res) {
    try {
      const { login } = req.params;

      const success = await User.update(login, {
        approval_status: 'APPROVED',
      });

      if (!success) {
        return res.status(404).json({ error: 'User not found' });
      }

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json({ message: 'User approved successfully' });
      }
      res.redirect('/api/users');
    } catch (error) {
      console.error('Error approving user:', error);
      res.status(500).json({ error: 'Failed to approve user' });
    }
  }

  static async rejectUser(req, res) {
    try {
      const { login } = req.params;

      const success = await User.update(login, {
        approval_status: 'REJECTED',
      });

      if (!success) {
        return res.status(404).json({ error: 'User not found' });
      }

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json({ message: 'User rejected successfully' });
      }
      res.redirect('/api/users');
    } catch (error) {
      console.error('Error rejecting user:', error);
      res.status(500).json({ error: 'Failed to reject user' });
    }
  }

  static async deleteUser(req, res) {
    try {
      const { login } = req.params;

      if (req.session?.user?.login === login) {
        return res.status(400).json({ error: 'Não podes remover a tua própria conta aqui. Usa o teu perfil.' });
      }

      const target = await User.findByLogin(login);
      if (!target) {
        return res.status(404).json({ error: 'Utilizador não encontrado.' });
      }

      const targetRole = String(target.grupo || target.grupo_nome || '').toUpperCase();
      if (targetRole === 'GESTOR') {
        return res.status(403).json({ error: 'Não é permitido remover contas de administradores.' });
      }

      const success = await User.delete(login);

      if (!success) {
        return res.status(404).json({ error: 'User not found' });
      }

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json({ message: 'User deleted successfully' });
      }
      res.redirect('/alunos_admin');
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ error: 'Failed to delete user' });
    }
  }
}
