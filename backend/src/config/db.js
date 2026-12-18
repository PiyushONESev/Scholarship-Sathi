import mongoose from 'mongoose';
import { env } from './env.js';

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });
}

export async function connectDB(uriOverride) {
  const uri = uriOverride !== undefined ? uriOverride : env.MONGODB_URI;

  if (!uri) {
    console.warn('MONGODB_URI not set. Starting server without MongoDB connection.');
    return false;
  }

  attachConnectionListeners();

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log('Connected to MongoDB Atlas');
    return true;
  } catch (err) {
    // Never log the connection string/credentials
    console.error('MongoDB connection error:', err.message);
    return false;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  return states[mongoose.connection.readyState] || 'disconnected';
}
