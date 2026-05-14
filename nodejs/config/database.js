import { MongoClient } from 'mongodb';

let client = null;
let db = null;

export async function connectDB() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017';
    const dbName = process.env.MONGO_DB || 'ipca';

    client = new MongoClient(mongoUri);
    await client.connect();
    db = client.db(dbName);

    console.log('✓ Connected to MongoDB');
    return db;
  } catch (error) {
    console.error('✗ Failed to connect to MongoDB:', error.message);
    process.exit(1);
  }
}

export function getDB() {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
}

export async function closeDB() {
  if (client) {
    await client.close();
    console.log('✓ Disconnected from MongoDB');
  }
}

export const getCollection = (collectionName) => {
  return getDB().collection(collectionName);
};
