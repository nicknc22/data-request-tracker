import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db = null;

export function getDb() {
  if (!db) {
    const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/database.sqlite');

    // Ensure the directory exists
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initializeDb() {
  const db = getDb();
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');

  db.exec(schema);

  // Run migrations for existing databases
  runMigrations(db);

  console.log('Database initialized successfully');
}

function runMigrations(db) {
  // Add linkedin_url column to contacts if it doesn't exist
  const columns = db.prepare("PRAGMA table_info(contacts)").all();
  const hasLinkedin = columns.some(col => col.name === 'linkedin_url');
  if (!hasLinkedin) {
    db.exec('ALTER TABLE contacts ADD COLUMN linkedin_url TEXT');
    console.log('Migration: Added linkedin_url column to contacts');
  }
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
