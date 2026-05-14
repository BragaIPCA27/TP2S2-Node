import { getCollection } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { toId } from '../utils/helpers.js';

export class Pauta {
  static async findAll(filters = {}) {
    try {
      const pautasCollection = getCollection('pautas');
      return await pautasCollection.aggregate([
        { $match: filters },
        { 
          $lookup: { 
            from: 'cursos', 
            localField: 'curso_id', 
            foreignField: '_id', 
            as: 'curso' 
          } 
        },
        { $unwind: { path: '$curso', preserveNullAndEmptyArrays: true } },
        { 
          $lookup: { 
            from: 'users', 
            localField: 'criado_por', 
            foreignField: 'login', 
            as: 'criador' 
          } 
        },
        { $unwind: { path: '$criador', preserveNullAndEmptyArrays: true } },
        { 
          $addFields: { 
            curso_nome: '$curso.nome',
            criado_por_nome: { $ifNull: ['$criador.perfil.nome', '$criado_por'] }
          } 
        },
        { $project: { curso: 0, criador: 0 } },
        { $sort: { created_at: -1 } }
      ]).toArray();
    } catch (error) {
      console.error('Error finding pautas:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const pautasCollection = getCollection('pautas');
      return await pautasCollection.findOne({ _id: toId(id) });
    } catch (error) {
      console.error('Error finding pauta:', error);
      return null;
    }
  }

  static async getDetailWithGrades(id, disciplinaId = null) {
    try {
      const pautasCollection = getCollection('pautas');
      
      const pipeline = [
        { $match: { _id: toId(id) } },
        { 
          $lookup: { 
            from: 'cursos', 
            localField: 'curso_id', 
            foreignField: '_id', 
            as: 'curso' 
          } 
        },
        { $unwind: { path: '$curso', preserveNullAndEmptyArrays: true } },
        // Lookup disciplines for this course via plano_estudos
        {
          $lookup: {
            from: 'plano_estudos',
            localField: 'curso_id',
            foreignField: 'curso_id',
            as: 'plano'
          }
        },
        // Filter plano by semester if needed (optional, but good for accuracy)
        {
          $addFields: {
            plano: {
              $filter: {
                input: '$plano',
                as: 'p',
                cond: { $eq: ['$$p.semestre', '$semestre'] }
              }
            }
          }
        },
        // Join with disciplines collection to get names
        {
          $lookup: {
            from: 'disciplinas',
            localField: 'plano.disciplina_id',
            foreignField: '_id',
            as: 'disciplinas'
          }
        },
        // Fetch all students enrolled in this course (Matriculas)
        {
          $lookup: {
            from: 'matriculas',
            localField: 'curso_id',
            foreignField: 'curso_id',
            as: 'matriculados'
          }
        },
        // Unwind matriculados to join with users
        { $unwind: { path: '$matriculados', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'users',
            localField: 'matriculados.login',
            foreignField: 'login',
            as: 'aluno_info'
          }
        },
        { $unwind: { path: '$aluno_info', preserveNullAndEmptyArrays: true } },
        // Lookup existing grades for this specific pauta + discipline + student
        {
          $lookup: {
            from: 'pauta_notas',
            let: { p_id: '$_id', d_id: toId(disciplinaId), login: '$matriculados.login' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$pauta_id', '$$p_id'] },
                      { $eq: ['$disciplina_id', '$$d_id'] },
                      { $eq: ['$login', '$$login'] }
                    ]
                  }
                }
              }
            ],
            as: 'grade_entry'
          }
        },
        { $unwind: { path: '$grade_entry', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: '$_id',
            curso_id: { $first: '$curso_id' },
            curso_nome: { $first: '$curso.nome' },
            ano_letivo: { $first: '$ano_letivo' },
            semestre: { $first: '$semestre' },
            epoca: { $first: '$epoca' },
            tipo_avaliacao: { $first: '$tipo_avaliacao' },
            criado_por: { $first: '$criado_por' },
            criado_em: { $first: '$criado_em' },
            disciplinas: { $first: '$disciplinas' },
            notas: {
              $push: {
                aluno_login: '$matriculados.login',
                nome_aluno: '$aluno_info.perfil.nome',
                nota: '$grade_entry.nota',
                observacao: '$grade_entry.observacao'
              }
            }
          }
        },
        {
          $addFields: {
            notas: {
              $filter: {
                input: '$notas',
                as: 'n',
                cond: { $ne: ['$$n.aluno_login', null] }
              }
            }
          }
        }
      ];

      const results = await pautasCollection.aggregate(pipeline).toArray();
      return results[0] || null;
    } catch (error) {
      console.error('Error getting pauta detail with grades:', error);
      return null;
    }
  }

  static async findByDisciplinaAndAluno(disciplinaId, login) {
    try {
      const pautasCollection = getCollection('pautas');
      return await pautasCollection.findOne({
        disciplina_id: toId(disciplinaId),
        login: login,
      });
    } catch (error) {
      console.error('Error finding pauta:', error);
      return null;
    }
  }

  static async create(pautaData) {
    try {
      pautaData.created_at = new Date();
      const pautasCollection = getCollection('pautas');
      const result = await pautasCollection.insertOne(pautaData);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating pauta:', error);
      throw error;
    }
  }

  static async update(id, updates) {
    try {
      updates.updated_at = new Date();
      const pautasCollection = getCollection('pautas');
      const result = await pautasCollection.updateOne(
        { _id: toId(id) },
        { $set: updates }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error updating pauta:', error);
      throw error;
    }
  }

  static async updateGrade(disciplinaId, login, nota) {
    try {
      const pautasCollection = getCollection('pautas');
      const result = await pautasCollection.updateOne(
        {
          disciplina_id: toId(disciplinaId),
          login: login,
        },
        {
          $set: {
            nota,
            updated_at: new Date(),
          },
        }
      );
      return result.modifiedCount > 0 || result.matchedCount > 0;
    } catch (error) {
      console.error('Error updating grade:', error);
      throw error;
    }
  }

  static async saveGrade(pautaId, login, disciplinaId, data) {
    try {
      const pautaNotasCollection = getCollection('pauta_notas');
      const result = await pautaNotasCollection.updateOne(
        { 
          pauta_id: toId(pautaId), 
          login: login,
          disciplina_id: toId(disciplinaId)
        },
        { 
          $set: { 
            nota: data.nota !== '' ? parseFloat(data.nota) : null, 
            observacao: data.observacao || null,
            registado_por: data.registado_por || 'system',
            registado_em: new Date(),
            updated_at: new Date()
          } 
        },
        { upsert: true }
      );
      return result.modifiedCount > 0 || result.upsertedCount > 0 || result.matchedCount > 0;
    } catch (error) {
      console.error('Error saving grade:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const pautasCollection = getCollection('pautas');
      const result = await pautasCollection.deleteOne({ _id: toId(id) });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting pauta:', error);
      throw error;
    }
  }

  static async countGradesByPautaId(pautaId) {
    try {
      const pautaNotasCollection = getCollection('pauta_notas');
      const id = toId(pautaId);
      // Count only grades that have a nota (not null)
      return await pautaNotasCollection.countDocuments({
        pauta_id: id,
        nota: { $ne: null }
      });
    } catch (error) {
      console.error('Error counting grades by pauta id:', error);
      return 0;
    }
  }
}
