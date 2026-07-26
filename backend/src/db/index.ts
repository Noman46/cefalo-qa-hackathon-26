import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSchema } from './schema.js';
import { seedIfEmpty } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Absolute path to the SQLite file under /database at the repo root. */
export const DB_PATH = path.resolve(
  __dirname,
  '../../../database/travel-planner.db',
);

let db: Database.Database | null = null;

function ensureDatabaseDirectory(): void {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function openConnection(): Database.Database {
  ensureDatabaseDirectory();
  const connection = new Database(DB_PATH);
  connection.pragma('journal_mode = WAL');
  connection.pragma('foreign_keys = ON');
  return connection;
}

/**
 * Opens (or creates) the SQLite database, applies schema, and seeds if empty.
 * Safe to call on every backend start — does not wipe existing data.
 */
export function initDatabase(): Database.Database {
  db = openConnection();
  createSchema(db);
  seedIfEmpty(db);
  console.log(`SQLite database ready at ${DB_PATH}`);
  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/** Removes the SQLite database file and related WAL/SHM sidecars. */
export function deleteDatabaseFiles(): void {
  closeDatabase();

  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const filePath = `${DB_PATH}${suffix}`;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

/**
 * Deletes the local database, recreates tables, and inserts seed data.
 * Intended for local development / workshop reset.
 */
export function resetDatabase(): Database.Database {
  deleteDatabaseFiles();
  db = openConnection();
  createSchema(db);
  seedIfEmpty(db);
  console.log(`SQLite database reset at ${DB_PATH}`);
  return db;
}

export type { Activity, Day, Destination, Trip } from './types.js';
