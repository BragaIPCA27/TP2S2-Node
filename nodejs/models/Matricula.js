import { getCollection } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { toId } from '../utils/helpers.js';

export class Matricula {
  static async findAll(filters = {}) {
    try {
      const matriculasCollection = getCollection('matriculas');
      return await matriculasCollection.find(filters).toArray();
    } catch (error) {
      console.error('Error finding matriculas:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const matriculasCollection = getCollection('matriculas');
      return await matriculasCollection.findOne({ _id: toId(id) });
    } catch (error) {
      console.error('Error finding matricula:', error);
      return null;
    }
  }

  static async findByAlunoAndCurso(login, curso_id) {
    try {
      const matriculasCollection = getCollection('matriculas');
      return await matriculasCollection.findOne({
        login,
        curso_id: toId(curso_id),
      });
    } catch (error) {
      console.error('Error finding matricula:', error);
      return null;
    }
  }

  static async create(matriculaData) {
    try {
      matriculaData.created_at = new Date();
      matriculaData.status = 'PENDING';
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.insertOne(matriculaData);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating matricula:', error);
      throw error;
    }
  }

  static async update(id, updates) {
    try {
      updates.updated_at = new Date();
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.updateOne(
        { _id: toId(id) },
        { $set: updates }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error updating matricula:', error);
      throw error;
    }
  }

  static async approve(id, approvedBy) {
    try {
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.updateOne(
        { _id: toId(id) },
        {
          $set: {
            status: 'APPROVED',
            approved_by: approvedBy,
            approved_at: new Date(),
            updated_at: new Date(),
          },
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error approving matricula:', error);
      throw error;
    }
  }

  static async reject(id, observacao = '') {
    try {
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.updateOne(
        { _id: toId(id) },
        {
          $set: {
            status: 'REJECTED',
            observacao: observacao,
            updated_at: new Date(),
          },
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error rejecting matricula:', error);
      throw error;
    }
  }

  static async requestCancel(id) {
    try {
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.updateOne(
        { _id: toId(id) },
        {
          $set: {
            status: 'CANCEL_PENDING',
            approved_by: null,
            approved_at: null,
            observacao: null,
            updated_at: new Date(),
          },
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error requesting cancellation:', error);
      throw error;
    }
  }

  static async rejectCancel(id, approvedBy) {
    try {
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.updateOne(
        { _id: toId(id) },
        {
          $set: {
            status: 'CANCEL_REJECTED',
            approved_by: approvedBy,
            approved_at: new Date(),
            updated_at: new Date(),
          },
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error rejecting cancellation:', error);
      throw error;
    }
  }

  static async approveCancel(id, approvedBy) {
    try {
      const matriculasCollection = getCollection('matriculas');
      const result = await matriculasCollection.updateOne(
        { _id: toId(id) },
        {
          $set: {
            status: 'CANCELLED',
            approved_by: approvedBy,
            approved_at: new Date(),
            updated_at: new Date(),
          },
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error approving cancellation:', error);
      throw error;
    }
  }

  static async countByCursoId(cursoId) {
    try {
      const matriculasCollection = getCollection('matriculas');
      const id = toId(cursoId);
      // Count only approved or cancelled-rejected matriculas (active students)
      return await matriculasCollection.countDocuments({
        curso_id: id,
        status: { $in: ['APPROVED', 'CANCEL_REJECTED'] }
      });
    } catch (error) {
      console.error('Error counting matriculas by course id:', error);
      return 0;
    }
  }
}
