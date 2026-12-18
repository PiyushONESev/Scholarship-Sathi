import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB, query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  const connected = await connectDB();
  if (!connected) {
    throw new Error('Cannot run migrations: PostgreSQL connection failed.');
  }

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = (await fs.readdir(migrationsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    console.log(`Applying migration: ${file}`);
    await query(sql);
  }

  console.log('All SQL migrations applied successfully.');
}

if (process.argv[1] === __filename) {
  runMigrations()
    .then(() => disconnectDB())
    .catch(async (err) => {
      console.error('Migration failed:', err.message);
      await disconnectDB();
      process.exit(1);
    });
}
