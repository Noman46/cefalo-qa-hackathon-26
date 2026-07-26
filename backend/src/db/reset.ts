/**
 * Development helper: wipe and re-seed the local SQLite database.
 *
 * Usage (from repo root):
 *   npm run db:reset
 *
 * Stop the backend first if it is running, so the DB file is not locked.
 */
import { closeDatabase, resetDatabase } from './index.js';

resetDatabase();
closeDatabase();
console.log('Database reset complete.');
