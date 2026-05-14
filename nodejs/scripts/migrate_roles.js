import { connectDB, getDB, closeDB } from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

async function migrateRoles() {
  try {
    console.log('Starting role migration...');
    await connectDB();
    const db = getDB();
    const usersCollection = db.collection('users');

    // Update all users with role 'ADMIN' or 'ADMINISTRADOR' to 'GESTOR'
    const result = await usersCollection.updateMany(
      { 
        $or: [
          { grupo: 'ADMIN' },
          { grupo: 'ADMINISTRADOR' },
          { grupo_nome: 'ADMIN' },
          { grupo_nome: 'ADMINISTRADOR' }
        ] 
      },
      { 
        $set: { 
          grupo: 'GESTOR',
          grupo_nome: 'GESTOR' 
        } 
      }
    );

    console.log(`Migration complete. Updated ${result.modifiedCount} users.`);
    
    // Verify results
    const admins = await usersCollection.countDocuments({ 
      $or: [{ grupo: 'ADMIN' }, { grupo_nome: 'ADMIN' }] 
    });
    console.log(`Remaining ADMINs: ${admins}`);

  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await closeDB();
  }
}

migrateRoles();
