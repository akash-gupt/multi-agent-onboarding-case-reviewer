import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { migrate } from './schema.js';

let dbInstance: Database.Database | null = null;

export function getDb(databasePath?: string): Database.Database {
  if (dbInstance) return dbInstance;

  const resolved =
    databasePath ??
    process.env.DATABASE_PATH ??
    path.join(process.cwd(), 'data', 'onboarding.sqlite');

  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  dbInstance = new Database(resolved);
  dbInstance.pragma('journal_mode = WAL');
  migrate(dbInstance);
  return dbInstance;
}

export function resetDbForTests(databasePath: string): Database.Database {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
  if (fs.existsSync(databasePath)) fs.unlinkSync(databasePath);
  return getDb(databasePath);
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
