import { getCollection } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { toId } from '../utils/helpers.js';

export class Disciplina {
  static async findAll(filters = {}) {
    try {
      const disciplinasCollection = getCollection('disciplinas');
      return await disciplinasCollection.find(filters).toArray();
    } catch (error) {
      console.error('Error finding disciplinas:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const disciplinasCollection = getCollection('disciplinas');
      return await disciplinasCollection.findOne({ _id: toId(id) });
    } catch (error) {
      console.error('Error finding disciplina:', error);
      return null;
    }
  }

  static async findByCurso(cursoId) {
    try {
      const disciplinasCollection = getCollection('disciplinas');
      return await disciplinasCollection
        .find({ curso_id: toId(cursoId) })
        .toArray();
    } catch (error) {
      console.error('Error finding disciplinas by curso:', error);
      throw error;
    }
  }

  static async create(disciplinaData) {
    try {
      disciplinaData.created_at = new Date();
      const disciplinasCollection = getCollection('disciplinas');
      
      // Get the next numeric ID
      const lastDisciplina = await disciplinasCollection
        .find({ _id: { $type: 'int' } })
        .sort({ _id: -1 })
        .limit(1)
        .toArray();
      
      const nextId = lastDisciplina.length > 0 ? lastDisciplina[0]._id + 1 : 1;
      disciplinaData._id = nextId;
      
      const result = await disciplinasCollection.insertOne(disciplinaData);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating disciplina:', error);
      throw error;
    }
  }

  static async update(id, updates) {
    try {
      updates.updated_at = new Date();
      const disciplinasCollection = getCollection('disciplinas');
      const result = await disciplinasCollection.updateOne(
        { _id: toId(id) },
        { $set: updates }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error updating disciplina:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const disciplinasCollection = getCollection('disciplinas');
      const result = await disciplinasCollection.deleteOne({
        _id: toId(id),
      });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting disciplina:', error);
      throw error;
    }
  }

  static async findByIds(ids) {
    try {
      const disciplinasCollection = getCollection('disciplinas');
      return await disciplinasCollection.find({ _id: { $in: ids } }).toArray();
    } catch (error) {
      console.error('Error finding disciplinas by ids:', error);
      return [];
    }
  }
}
