import { Pauta } from '../../models/Pauta.js';
import { PlanoEstudos } from '../../models/PlanoEstudos.js';
import { Matricula } from '../../models/Matricula.js';
import { Curso } from '../../models/Curso.js';
import { toId } from '../../utils/helpers.js';

export class PautaController {
  static async listAll(req, res) {
    try {
      const pautas = await Pauta.findAll();

      // Enhance each pauta with detailed information
      const pautasWithDetails = await Promise.all(pautas.map(async (pauta) => {
        let detalhes = 'Dados indisponíveis';

        if (pauta.curso_id) {
          try {
            const disciplinaCount = await PlanoEstudos.countByCursoId(pauta.curso_id);
            const disciplinaIds = await PlanoEstudos.getDisciplinaIdsByCursoId(pauta.curso_id);
            const matriculaCount = await Matricula.countByCursoId(pauta.curso_id);
            const gradeCount = await Pauta.countGradesByPautaId(pauta._id);
            const totalPossible = disciplinaCount * matriculaCount;

            detalhes = `📚 ${disciplinaCount} disciplines • 👨‍🎓 ${matriculaCount} students • 📝 ${gradeCount}/${totalPossible} grades`;
          } catch (e) {
            console.error('Error calculating pauta details:', e);
            detalhes = 'Erro ao calcular detalhes';
          }
        }

        return {
          ...pauta,
          data_criacao: pauta.criado_em || pauta.created_at || null,
          detalhes
        };
      }));

      // Load cursos so staff/admin can create pautas (populates the select)
      let cursos = [];
      try {
        cursos = await Curso.findAll();
        console.log('PautaController.listAll: loaded', cursos.length, 'cursos');
        if (cursos.length > 0) console.log('Sample curso names:', cursos.slice(0,5).map(c => c.nome));
      } catch (e) {
        console.error('Error loading cursos for pautas view:', e);
      }

      res.render('pautas', {
        pautas: pautasWithDetails,
        cursos,
        user: req.session.user,
        error: req.query?.error ? String(req.query.error) : null,
        success: req.query?.success ? String(req.query.success) : null
      });
    } catch (error) {
      console.error('Error listing pautas:', error);
      res.render('pautas', {
        pautas: [],
        cursos: [],
        user: req.session.user,
        error: 'Erro ao carregar pautas',
        success: null
      });
    }
  }

  static async getByDisciplinaAndAluno(req, res) {
    try {
      const { disciplinaId, login } = req.params;
      const pauta = await Pauta.findByDisciplinaAndAluno(
        disciplinaId,
        login
      );

      if (!pauta) {
        return res.status(404).json({ error: 'Pauta not found' });
      }

      res.json(pauta);
    } catch (error) {
      console.error('Error getting pauta:', error);
      res.status(500).json({ error: 'Failed to get pauta' });
    }
  }

  static async getDetail(req, res) {
    try {
      const { id } = req.params;
      const { disciplina_id } = req.query;
      const pauta = await Pauta.getDetailWithGrades(id, disciplina_id);
      
      if (!pauta) {
        if (req.xhr || req.headers.accept?.includes('application/json')) {
          return res.status(404).json({ error: 'Pauta not found' });
        }
        return res.status(404).render('error', { message: 'Pauta não encontrada', user: req.session.user });
      }

      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json(pauta);
      }

      res.render('pauta-detail', { 
        pauta,
        user: req.session.user,
        error: null,
        success: null
      });
    } catch (error) {
      console.error('Error getting pauta detail:', error);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(500).json({ error: 'Failed to get pauta detail' });
      }
      res.status(500).render('error', { message: 'Erro ao carregar detalhes da pauta', user: req.session.user });
    }
  }

  static async saveGrade(req, res) {
    try {
      const { id, login } = req.params;
      const { nota, observacao, disciplina_id } = req.body;
      const currentUser = req.session.user?.login || 'system';

      if (!disciplina_id) {
        return res.status(400).json({ success: false, error: 'disciplina_id é obrigatório' });
      }

      const success = await Pauta.saveGrade(id, login, disciplina_id, {
        nota,
        observacao,
        registado_por: currentUser
      });

      if (!success) {
        return res.status(404).json({ success: false, error: 'Entry not found' });
      }

      res.json({ success: true, message: 'Nota guardada com sucesso' });
    } catch (error) {
      console.error('Error in saveGrade controller:', error);
      res.status(500).json({ success: false, error: 'Erro ao guardar nota' });
    }
  }

  static async create(req, res) {
    try {
      const { curso_id, semestre, ano_letivo, tipo_avaliacao, epoca } = req.body;

      if (!curso_id || !semestre || !ano_letivo || !tipo_avaliacao || !epoca) {
        return res.status(400).render('pautas', {
          pautas: await Pauta.findAll(),
          cursos: await Curso.findAll(),
          user: req.session.user,
          error: 'Preenche todos os campos para criar a pauta.',
          success: null,
        });
      }

      const curso = await Curso.findById(curso_id);
      if (!curso) {
        return res.status(400).render('pautas', {
          pautas: await Pauta.findAll(),
          cursos: await Curso.findAll(),
          user: req.session.user,
          error: 'Curso inválido.',
          success: null,
        });
      }

      const pautaData = {
        curso_id: toId(curso_id),
        curso_nome: curso.nome,
        semestre: parseInt(semestre, 10),
        ano_letivo,
        tipo_avaliacao,
        epoca,
        criado_por: req.session.user?.login || 'system',
        criado_em: new Date(),
        created_at: new Date(),
      };

      await Pauta.create(pautaData);
      return res.redirect('/pautas?success=' + encodeURIComponent('Pauta criada com sucesso.'));
    } catch (error) {
      console.error('Error creating pauta:', error);
      const [pautas, cursos] = await Promise.all([Pauta.findAll(), Curso.findAll()]);
      return res.status(500).render('pautas', {
        pautas,
        cursos,
        user: req.session.user,
        error: 'Erro ao criar pauta. Tenta novamente.',
        success: null,
      });
    }
  }

  static async updateGrade(req, res) {
    try {
      const { disciplinaId, login } = req.params;
      const { nota } = req.body;

      if (nota === undefined || nota === null) {
        return res.status(400).json({ error: 'nota is required' });
      }

      const success = await Pauta.updateGrade(disciplinaId, login, nota);

      if (!success) {
        return res
          .status(404)
          .json({ error: 'Pauta entry not found for update' });
      }

      res.json({ message: 'Grade updated successfully' });
    } catch (error) {
      console.error('Error updating grade:', error);
      res.status(500).json({ error: 'Failed to update grade' });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const success = await Pauta.delete(id);

      if (!success) {
        return res.status(404).json({ error: 'Pauta not found' });
      }

      res.json({ message: 'Pauta deleted successfully' });
    } catch (error) {
      console.error('Error deleting pauta:', error);
      res.status(500).json({ error: 'Failed to delete pauta' });
    }
  }
}
