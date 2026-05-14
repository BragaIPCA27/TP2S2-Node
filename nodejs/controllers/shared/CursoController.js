import { Curso } from '../../models/Curso.js';
import { Matricula } from '../../models/Matricula.js';
import { User } from '../../models/User.js';
import { PlanoEstudos } from '../../models/PlanoEstudos.js';
import { Disciplina } from '../../models/Disciplina.js';

export class CursoController {
  static async listAll(req, res) {
    try {
      const cursos = await Curso.findAll();
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json(cursos);
      }

      res.render('cursos', { 
        cursos, 
        user: req.session.user,
        error: null,
        success: null
      });
    } catch (error) {
      console.error('Error listing cursos:', error);
      res.render('cursos', { 
        cursos: [], 
        user: req.session.user,
        error: 'Erro ao carregar cursos',
        success: null
      });
    }
  }

  static async getDetail(req, res) {
    try {
      const { id } = req.params;
      const curso = await Curso.findById(id);

      if (!curso) {
        return res.status(404).render('error', {
          message: 'Curso não encontrado',
          user: req.session.user
        });
      }

      // Get disciplines for this course
      let disciplinas = [];
      try {
        // Find all plano_estudos entries for this course
        const planoEstudos = await PlanoEstudos.findByCursoId(id);
        const disciplinaIds = planoEstudos.map(pe => pe.disciplina_id);

        // If there are discipline ids, fetch the disciplines
        if (disciplinaIds.length > 0) {
          disciplinas = await Disciplina.findByIds(disciplinaIds);
        }
      } catch (error) {
        console.error('Error fetching disciplines for curso:', error);
        // We don't want to fail the whole request if we can't get disciplines, so we'll just leave disciplinas as empty array
      }

      res.render('curso-detail', {
        curso,
        disciplinas,
        user: req.session.user,
        error: null,
        success: null
      });
    } catch (error) {
      console.error('Error getting curso detail:', error);
      res.status(500).render('error', {
        message: 'Erro ao carregar curso',
        user: req.session.user
      });
    }
  }

  static async create(req, res) {
    try {
      const { nome, descricao, duracao } = req.body;

      if (!nome) {
        if (req.headers.accept && req.headers.accept.includes('application/json')) {
          return res.status(400).json({ error: 'Nome is required' });
        }

        return res.redirect('/cursos?error=Nome+é+obrigatório');
      }

      const cursoData = {
        nome,
        descricao: descricao || '',
        duracao: duracao || 0,
      };

      const id = await Curso.create(cursoData);

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(201).json({ id, message: 'Curso created successfully' });
      }

      return res.redirect('/cursos?success=Curso+criado+com+sucesso');
    } catch (error) {
      console.error('Error creating curso:', error);

      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.status(500).json({ error: 'Failed to create curso' });
      }

      return res.redirect('/cursos?error=' + encodeURIComponent(error.message));
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const { nome, descricao, duracao } = req.body;

      const success = await Curso.update(id, {
        nome,
        descricao,
        duracao,
      });

      if (!success) {
        return res.status(404).json({ error: 'Curso not found' });
      }

      res.json({ message: 'Curso updated successfully' });
    } catch (error) {
      console.error('Error updating curso:', error);
      res.status(500).json({ error: 'Failed to update curso' });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const success = await Curso.delete(id);

      if (!success) {
        return res.status(404).json({ error: 'Curso not found' });
      }

      res.json({ message: 'Curso deleted successfully' });
    } catch (error) {
      console.error('Error deleting curso:', error);
      res.status(500).json({ error: 'Failed to delete curso' });
    }
  }
}
