import { getCollection } from '../config/database.js';
import { ObjectId } from 'mongodb';

export class Notificacao {
  static async create(login, mensagem) {
    try {
      const db = getCollection('aluno_notificacoes');
      const result = await db.insertOne({
        login,
        mensagem,
        created_at: new Date(),
        read_at: null,
        dismissed_at: null,
      });
      return result.insertedId;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  static async listUnread(login) {
    try {
      const db = getCollection('aluno_notificacoes');
      return await db.find({
        login,
        dismissed_at: null,
      }).sort({ created_at: -1 }).toArray();
    } catch (error) {
      console.error('Error listing notifications:', error);
      return [];
    }
  }

  static async countUnread(login) {
    try {
      const db = getCollection('aluno_notificacoes');
      return await db.countDocuments({
        login,
        read_at: null,
        dismissed_at: null,
      });
    } catch (error) {
      console.error('Error counting notifications:', error);
      return 0;
    }
  }

  static async markAsRead(login) {
    try {
      const db = getCollection('aluno_notificacoes');
      const result = await db.updateMany(
        { login, read_at: null, dismissed_at: null },
        { $set: { read_at: new Date() } }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      return false;
    }
  }

  static async dismiss(login, notificacaoId) {
    try {
      const db = getCollection('aluno_notificacoes');
      const result = await db.updateOne(
        { _id: new ObjectId(notificacaoId), login },
        { 
          $set: { 
            dismissed_at: new Date(),
            read_at: new Date() 
          } 
        }
      );
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error dismissing notification:', error);
      return false;
    }
  }
}
