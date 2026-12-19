import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'smart_note_assistant.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

/**
 * Opens and initializes the local SQLite foundation with UTF-8 support for Tamil and English.
 * Full entity tables and repositories will be introduced in Phase 2 / Phase 4.
 */
export async function getLocalDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      theme_mode TEXT NOT NULL DEFAULT 'system',
      updated_at TEXT NOT NULL
    );
  `);

  dbInstance = db;
  return db;
}
