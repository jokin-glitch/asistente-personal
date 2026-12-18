import * as SQLite from 'expo-sqlite';

// Base de datos local (primero local; la copia en Drive llega en la Fase 2).
export const db = SQLite.openDatabaseSync('asistente.db');

const MIGRATIONS: string[] = [
  // v1
  `
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    notes TEXT,
    due TEXT,
    priority TEXT NOT NULL DEFAULT 'media',
    kind TEXT NOT NULL DEFAULT 'tarea',
    done INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    done_at TEXT
  );
  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    notes TEXT,
    at TEXT NOT NULL,
    notification_id TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT,
    category TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    input TEXT,
    action_type TEXT NOT NULL,
    summary TEXT NOT NULL,
    ref_table TEXT,
    ref_id TEXT,
    undone INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS inbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  `,
];

export function migrate() {
  db.execSync('PRAGMA journal_mode = WAL;');
  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    db.withTransactionSync(() => {
      db.execSync(MIGRATIONS[version]);
      db.execSync(`PRAGMA user_version = ${version + 1}`);
    });
    version++;
  }
}

// Suscripción mínima para refrescar pantallas cuando cambian los datos.
type Listener = () => void;
const listeners = new Set<Listener>();
export function onDataChanged(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export function notifyDataChanged() {
  listeners.forEach((l) => l());
}

export const nowIso = () => new Date().toISOString();
