import { getCollection } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { toId } from '../utils/helpers.js';

export class PlanoEstudos {
  static async findAll() {
    try {
      const db = getCollection('plano_estudos');
      return await db.aggregate([
        {
          $lookup: {
            from: 'cursos',
            localField: 'curso_id',
            foreignField: '_id',
            as: 'curso_info'
          }
        },
        {
          $lookup: {
            from: 'disciplinas',
            localField: 'disciplina_id',
            foreignField: '_id',
            as: 'disciplina_info'
          }
        },
        {
          $unwind: '$curso_info'
        },
        {
          $unwind: '$disciplina_info'
        },
        {
          $project: {
            _id: 1,
            curso_id: 1,
            disciplina_id: 1,
            semestre: 1,
            submetido_por: 1,
            submetido_em: 1,
            curso_nome: '$curso_info.nome',
            disciplina_nome: '$disciplina_info.nome'
          }
        },
        {
          $sort: { curso_nome: 1, semestre: 1, disciplina_nome: 1 }
        }
      ]).toArray();
    } catch (error) {
      console.error('Error finding plano_estudos:', error);
      return [];
    }
  }

  static async findByAluno(login) {
    try {
      const db = getCollection('plano_estudos');
      
      // Get all approved courses for student
      const matriculas = await getCollection('matriculas')
        .find({ login, status: { $in: ['APPROVED', 'CANCEL_REJECTED'] } })
        .toArray();
        
      const cursoIds = matriculas.map(m => m.curso_id);
      
      return await db.aggregate([
        {
          $match: {
            curso_id: { $in: cursoIds }
          }
        },
        {
          $lookup: {
            from: 'cursos',
            localField: 'curso_id',
            foreignField: '_id',
            as: 'curso_info'
          }
        },
        {
          $lookup: {
            from: 'disciplinas',
            localField: 'disciplina_id',
            foreignField: '_id',
            as: 'disciplina_info'
          }
        },
        {
          $unwind: '$curso_info'
        },
        {
          $unwind: '$disciplina_info'
        },
        {
          $project: {
            _id: 1,
            curso_id: 1,
            disciplina_id: 1,
            semestre: 1,
            submetido_por: 1,
            submetido_em: 1,
            curso_nome: '$curso_info.nome',
            disciplina_nome: '$disciplina_info.nome'
          }
        },
        {
          $sort: { curso_nome: 1, semestre: 1, disciplina_nome: 1 }
        }
      ]).toArray();
    } catch (error) {
      console.error('Error finding plano_estudos for aluno:', error);
      return [];
    }
  }

  static async create(data) {
    try {
      const db = getCollection('plano_estudos');
      // Verify no duplicates
      const existing = await db.findOne({
        curso_id: parseInt(data.curso_id),
        disciplina_id: parseInt(data.disciplina_id)
      });
      
      if (existing) {
        return false;
      }
      
      data.curso_id = parseInt(data.curso_id);
      data.disciplina_id = parseInt(data.disciplina_id);
      data.semestre = parseInt(data.semestre);
      data.submetido_em = new Date();
      
      const result = await db.insertOne(data);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating plano_estudos:', error);
      throw error;
    }
  }

  static async delete(curso_id, disciplina_id) {
    try {
      const db = getCollection('plano_estudos');
      const result = await db.deleteOne({
        curso_id: parseInt(curso_id),
        disciplina_id: parseInt(disciplina_id)
      });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting plano_estudos:', error);
      return false;
    }
  }

  static async findByCursoId(cursoId) {
    try {
      const db = getCollection('plano_estudos');
      const id = toId(cursoId);
      return await db.find({ curso_id: id }).toArray();
    } catch (error) {
      console.error('Error finding plano_estudos by course id:', error);
      return [];
    }
  }

  static async countByCursoId(cursoId) {
    try {
      const db = getCollection('plano_estudos');
      const id = toId(cursoId);
      return await db.countDocuments({ curso_id: id });
    } catch (error) {
      console.error('Error counting plano_estudos by course id:', error);
      return 0;
    }
  }

  static async getDisciplinaIdsByCursoId(cursoId) {
    try {
      const db = getCollection('plano_estudos');
      const id = toId(cursoId);
      const planoEstudos = await db.find({ curso_id: id }).toArray();
      return planoEstudos.map(pe => pe.disciplina_id);
    } catch (error) {
      console.error('Error getting disciplina ids by course id:', error);
      return [];
    }
  }
}
