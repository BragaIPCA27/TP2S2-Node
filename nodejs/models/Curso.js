import { getCollection } from '../config/database.js';
import { ObjectId } from 'mongodb';
import { toId } from '../utils/helpers.js';

export class Curso {
  static async findAll(filters = {}) {
    try {
      const cursosCollection = getCollection('cursos');
      return await cursosCollection.find(filters).toArray();
    } catch (error) {
      console.error('Error finding cursos:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const cursosCollection = getCollection('cursos');
      return await cursosCollection.findOne({ _id: toId(id) });
    } catch (error) {
      console.error('Error finding curso:', error);
      return null;
    }
  }

  static async create(cursoData) {
    try {
      cursoData.created_at = new Date();
      const cursosCollection = getCollection('cursos');
      const result = await cursosCollection.insertOne(cursoData);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating curso:', error);
      throw error;
    }
  }

  static async update(id, updates) {
    try {
      updates.updated_at = new Date();
      const cursosCollection = getCollection('cursos');
      const result = await cursosCollection.updateOne(
        { _id: toId(id) },
        { $set: updates }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error updating curso:', error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      const cursosCollection = getCollection('cursos');
      const result = await cursosCollection.deleteOne({ _id: toId(id) });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting curso:', error);
      throw error;
    }
  }
}
