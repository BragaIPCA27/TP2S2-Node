import { Disciplina } from '../../models/Disciplina.js';

export class DisciplinaController {
  static async listAll(req, res) {
    try {
      const disciplinas = await Disciplina.findAll();
      if (req.headers.accept && req.headers.accept.includes('application/json')) {
        return res.json(disciplinas);
      }

      res.render('disciplinas', { 
        disciplinas,
        user: req.session.user,
        error: null,
        success: null
      });
    } catch (error) {
      console.error('Error listing disciplinas:', error);
      res.render('disciplinas', { 
        disciplinas: [],
        user: req.session.user,
        error: 'Erro ao carregar disciplinas',
        success: null
      });
    }
  }

  static async getByCurso(req, res) {
    try {
      const { cursoId } = req.params;
      const disciplinas = await Disciplina.findByCurso(cursoId);
      res.json(disciplinas);
    } catch (error) {
      console.error('Error getting disciplinas by curso:', error);
      res.status(500).json({ error: 'Failed to get disciplinas' });
    }
  }

  static async getDetail(req, res) {
    try {
      const { id } = req.params;
      const disciplina = await Disciplina.findById(id);

      if (!disciplina) {
        return res.status(404).json({ error: 'Disciplina not found' });
      }

      res.json(disciplina);
    } catch (error) {
      console.error('Error getting disciplina detail:', error);
      res.status(500).json({ error: 'Failed to get disciplina detail' });
    }
  }

  static async create(req, res) {
    try {
      const { nome, descricao } = req.body;

      if (!nome) {
        return res.status(400).json({
          error: 'nome is required',
        });
      }

      const disciplinaData = {
        nome,
        descricao: descricao || '',
        submetido_em: new Date(),
        submetido_por: req.session.user?.nome || 'gestor'
      };

      const id = await Disciplina.create(disciplinaData);
      res
        .status(201)
        .json({ id, message: 'Disciplina created successfully' });
    } catch (error) {
      console.error('Error creating disciplina:', error);
      res.status(500).json({ error: 'Failed to create disciplina' });
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const { nome, descricao } = req.body;

      const success = await Disciplina.update(id, {
        nome,
        descricao,
      });

      if (!success) {
        return res.status(404).json({ error: 'Disciplina not found' });
      }

      res.json({ message: 'Disciplina updated successfully' });
    } catch (error) {
      console.error('Error updating disciplina:', error);
      res.status(500).json({ error: 'Failed to update disciplina' });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const success = await Disciplina.delete(id);

      if (!success) {
        return res.status(404).json({ error: 'Disciplina not found' });
      }

      res.json({ message: 'Disciplina deleted successfully' });
    } catch (error) {
      console.error('Error deleting disciplina:', error);
      res.status(500).json({ error: 'Failed to delete disciplina' });
    }
  }
}
