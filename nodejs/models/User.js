import { getCollection } from '../config/database.js';
import { md5 } from '../utils/helpers.js';
import { ROLES } from '../constants/roles.js';

export class User {
  static async findByLogin(login) {
    try {
      const usersCollection = getCollection('users');
      return await usersCollection.findOne({ login });
    } catch (error) {
      console.error('Error finding user:', error);
      return null;
    }
  }

  static async authenticate(login, password) {
    try {
      const passwordMd5 = md5(password);
      const usersCollection = getCollection('users');
      return await usersCollection.findOne({
        login,
        pwd: passwordMd5,
      });
    } catch (error) {
      console.error('Error authenticating user:', error);
      return null;
    }
  }

  static async create(userData) {
    try {
      userData.pwd = md5(userData.pwd);
      userData.created_at = new Date();
      userData.approval_status = 'PENDING';
      const usersCollection = getCollection('users');
      const result = await usersCollection.insertOne(userData);
      return result.insertedId;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  static async update(login, updates) {
    try {
      updates.updated_at = new Date();
      const usersCollection = getCollection('users');
      const result = await usersCollection.updateOne(
        { login },
        { $set: updates }
      );
      return result.modifiedCount > 0 || result.matchedCount > 0;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  static async getProfile(login) {
    try {
      const user = await this.findByLogin(login);
      if (!user) return null;

      return {
        login: user.login || login,
        nome: user.perfil?.nome || '',
        email: user.perfil?.email || '',
        telefone: user.perfil?.telefone || '',
        morada: user.perfil?.morada || '',
        foto_path: user.perfil?.foto_path || null,
        grupo: user.grupo || 'ALUNO',
      };
    } catch (error) {
      console.error('Error getting profile:', error);
      return null;
    }
  }

  static async updateProfile(login, profileData) {
    try {
      const usersCollection = getCollection('users');
      const result = await usersCollection.updateOne(
        { login },
        { $set: { perfil: profileData, updated_at: new Date() } }
      );
      return result.modifiedCount > 0 || result.matchedCount > 0;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  }

  static async findAll(filters = {}) {
    try {
      const usersCollection = getCollection('users');
      return await usersCollection.find(filters).toArray();
    } catch (error) {
      console.error('Error finding users:', error);
      throw error;
    }
  }

  static async delete(login) {
    try {
      const usersCollection = getCollection('users');
      const result = await usersCollection.deleteOne({ login });
      return result.deletedCount > 0;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }
}
