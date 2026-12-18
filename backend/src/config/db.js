import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

let pool = null;
let dbConnected = false;

export async function connectDB(uriOverride) {
  const connectionString = uriOverride !== undefined ? uriOverride : env.DATABASE_URL;

  if (!connectionString || !/^postgres(ql)?:\/\//i.test(connectionString)) {
    console.warn('DATABASE_URL not set or invalid. Starting server without PostgreSQL connection.');
    dbConnected = false;
    return false;
  }

  try {
    if (pool) {
      await pool.end().catch(() => {});
    }

    pool = new Pool({
      connectionString,
      ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
        ? false
        : { rejectUnauthorized: false },
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
      max: 10
    });

    pool.on('error', (err) => {
      dbConnected = false;
      console.error('PostgreSQL pool error:', err.message);
    });

    await pool.query('SELECT 1');
    dbConnected = true;
    console.log('Connected to Supabase PostgreSQL');
    return true;
  } catch (err) {
    dbConnected = false;
    if (pool) {
      await pool.end().catch(() => {});
      pool = null;
    }
    // Never log connection string / credentials
    console.error('PostgreSQL connection error:', err.message);
    return false;
  }
}

export async function query(text, params = []) {
  if (!pool) {
    throw new Error('PostgreSQL database is not connected.');
  }
  const result = await pool.query(text, params);
  dbConnected = true;
  return result;
}

export async function withTransaction(fn) {
  if (!pool) {
    throw new Error('PostgreSQL database is not connected.');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function disconnectDB() {
  dbConnected = false;
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export function getDbStatus() {
  return dbConnected && pool ? 'connected' : 'disconnected';
}
