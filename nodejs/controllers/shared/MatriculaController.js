import { Matricula } from '../../models/Matricula.js';
import { Curso } from '../../models/Curso.js';
import { ObjectId } from 'mongodb';
import { normalizeGroup } from '../../utils/helpers.js';

export class MatriculaController {
  static async listAll(req, res) {
    try {
      const isAluno = normalizeGroup(req.session?.user?.grupo || req.session?.user?.grupo_nome) === 'ALUNO';
      const matriculas = isAluno
        ? await Matricula.findAll({ login: req.session.user.login })
        : await Matricula.findAll();
      const cursos = await Curso.findAll();

      const cursoNomeById = new Map(
        cursos.map((curso) => [String(curso._id), curso.nome || ''])
      );

      const matriculasComCurso = matriculas.map((matricula) => {
        const cursoNome = cursoNomeById.get(String(matricula.curso_id)) || '';
        return {
          ...matricula,
          curso_nome: cursoNome,
        };
      });

      const cursoIdsJaInscritos = new Set(
        matriculas
          .filter((matricula) => !['REJECTED', 'CANCELLED'].includes(matricula.status))
          .map((matricula) => String(matricula.curso_id))
      );

      const disponiveisParaMatricula = isAluno
        ? cursos.filter((curso) => !cursoIdsJaInscritos.has(String(curso._id)))
        : cursos;

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json({
          matriculas: matriculasComCurso,
          disponiveisParaMatricula,
        });
      }

      res.render('matriculas', { 
        matriculas: matriculasComCurso,
        disponiveisParaMatricula,
        user: req.session.user,
        error: null,
        success: null
      });
    } catch (error) {
      console.error('Error listing matriculas:', error);
      res.render('matriculas', { 
        matriculas: [],
        disponiveisParaMatricula: [],
        user: req.session.user,
        error: 'Erro ao carregar matrículas',
        success: null
      });
    }
  }

  static async getByAluno(req, res) {
    try {
      const { login } = req.params;
      const matriculas = await Matricula.findAll({ login });
      res.json(matriculas);
    } catch (error) {
      console.error('Error getting aluno matriculas:', error);
      res.status(500).json({ error: 'Failed to get matriculas' });
    }
  }

  static async getDetail(req, res) {
    try {
      const { id } = req.params;
      const matricula = await Matricula.findById(id);

      if (!matricula) {
        return res.status(404).json({ error: 'Matricula not found' });
      }

      res.json(matricula);
    } catch (error) {
      console.error('Error getting matricula detail:', error);
      res.status(500).json({ error: 'Failed to get matricula detail' });
    }
  }

  static async create(req, res) {
    try {
      // Allow taking login from body or from session if available
      const login = req.body.login || (req.session.user && req.session.user.login);
      const { curso_id } = req.body;

      if (!login || !curso_id) {
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
          return res.status(400).json({ error: 'login and curso_id are required' });
        }
        return res.redirect('/matriculas?error=missing_data');
      }

      // Check if already enrolled
      const existing = await Matricula.findByAlunoAndCurso(login, curso_id);
      if (existing) {
        if (['REJECTED', 'CANCELLED'].includes(existing.status)) {
          // Reactivate as pending
          await Matricula.update(existing._id, {
             status: 'PENDING',
             approved_by: null,
             approved_at: null,
             observacao: null
          });
          if (req.headers.accept && req.headers.accept.includes('application/json')) {
            return res.json({ message: 'Matricula reactivated successfully' });
          }
          return res.redirect('/matriculas');
        }

        if (req.headers.accept && req.headers.accept.includes('application/json')) {
          return res.status(409).json({ error: 'Aluno already enrolled in this course' });
        }
        return res.redirect('/matriculas?error=already_registered');
      }

      const matriculaData = {
        login,
        curso_id:
          typeof curso_id === 'string' && /^\d+$/.test(curso_id)
            ? Number(curso_id)
            : (typeof curso_id === 'string' && /^[a-fA-F0-9]{24}$/.test(curso_id)
                ? new ObjectId(curso_id)
                : curso_id),
        status: 'PENDING',
      };

      await Matricula.create(matriculaData);
      
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(201).json({ message: 'Matricula created successfully' });
      }
      res.redirect('/matriculas');
    } catch (error) {
      console.error('Error creating matricula:', error);
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(500).json({ error: 'Failed to create matricula' });
      }
      res.redirect('/matriculas?error=server_error');
    }
  }

  static async approve(req, res) {
    try {
      const { id } = req.params;
      const approvedBy = req.session.user ? req.session.user.login : req.body.approvedBy;

      const matricula = await Matricula.findById(id);
      if (!matricula) {
        return res.status(404).json({ error: 'Matricula not found' });
      }

      let success;
      if (matricula.status === 'CANCEL_PENDING') {
        success = await Matricula.approveCancel(id, approvedBy);
      } else if (matricula.status === 'CANCEL_REJECTED') {
        // Restore to APPROVED
        success = await Matricula.approve(id, approvedBy);
      } else {
        success = await Matricula.approve(id, approvedBy);
      }

      const isJson = req.headers.accept && req.headers.accept.includes('application/json');
      if (isJson) {
        return res.json({ message: 'Operation successful' });
      }
      res.redirect(req.get('referer') || '/admin/matriculas');
    } catch (error) {
      console.error('Error approving matricula:', error);
      res.status(500).json({ error: 'Failed to approve matricula' });
    }
  }

  static async reject(req, res) {
    try {
      const { id } = req.params;
      const approvedBy = req.session.user ? req.session.user.login : null;
      const { reason } = req.body;

      const matricula = await Matricula.findById(id);
      if (!matricula) {
        return res.status(404).json({ error: 'Matricula not found' });
      }

      let success;
      if (matricula.status === 'CANCEL_PENDING') {
        success = await Matricula.rejectCancel(id, approvedBy);
      } else {
        success = await Matricula.reject(id, reason || '');
      }

      const isJson = req.headers.accept && req.headers.accept.includes('application/json');
      if (isJson) {
        return res.json({ message: 'Operation successful' });
      }
      res.redirect(req.get('referer') || '/admin/matriculas');
    } catch (error) {
      console.error('Error rejecting matricula:', error);
      res.status(500).json({ error: 'Failed to reject matricula' });
    }
  }

  static async requestCancel(req, res) {
    try {
      const { id } = req.params;
      const matricula = await Matricula.findById(id);
      if (!matricula) {
        return res.status(404).json({ error: 'Matricula not found' });
      }

      if (['APPROVED', 'CANCEL_REJECTED'].includes(matricula.status)) {
        await Matricula.requestCancel(id);
      }

      const isJson = req.headers.accept && req.headers.accept.includes('application/json');
      if (isJson) {
        return res.json({ message: 'Cancellation requested' });
      }
      res.redirect('/matriculas');
    } catch (error) {
      console.error('Error requesting cancellation:', error);
      res.status(500).json({ error: 'Failed to request cancellation' });
    }
  }
  
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const { getCollection } = await import('../config/database.js');
      await getCollection('matriculas').deleteOne({ _id: new ObjectId(id) });
      
      const isJson = req.headers.accept && req.headers.accept.includes('application/json');
      if (isJson) {
        return res.json({ message: 'Deleted successfully' });
      }
      res.redirect(req.get('referer') || '/admin/matriculas');
    } catch (error) {
       console.error('Error deleting matricula', error);
       res.status(500).json({ error: 'Failed to delete' });
    }
  }
}
