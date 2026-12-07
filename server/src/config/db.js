import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  mongoose.connect(env.mongoUri, { maxPoolSize: 20, serverSelectionTimeoutMS: 8000 });
  const conn = await mongoose.connection.asPromise();
  console.log(`[mongo] connected: ${conn.name}`);
  return conn;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
