import type Database from 'better-sqlite3';
import { emptyProgress } from '../../shared/progress-model.js';

const migrations = [
  {
    version: 1,
    apply(db: Database.Database): void {
      db.exec(`
        CREATE TABLE progress_snapshot (
          slot INTEGER PRIMARY KEY CHECK (slot = 1),
          revision INTEGER NOT NULL CHECK (revision >= 0),
          payload TEXT NOT NULL
        )
      `);
      db.prepare(
        'INSERT INTO progress_snapshot (slot, revision, payload) VALUES (1, 0, ?)',
      ).run(JSON.stringify(emptyProgress()));
    },
  },
] as const;

export const CURRENT_SCHEMA_VERSION = migrations.length;

// A migration and its marker commit together. Unknown versions fail closed.
export function migrate(db: Database.Database): void {
  db.transaction(() => {
    db.exec(
      'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY)',
    );
    const applied = db
      .prepare('SELECT version FROM schema_migrations ORDER BY version')
      .all() as { version: number }[];
    if (
      applied.length > migrations.length ||
      applied.some((row, index) => row.version !== migrations[index]?.version)
    ) {
      throw new Error('Unsupported or inconsistent database schema version');
    }
    for (const migration of migrations.slice(applied.length)) {
      migration.apply(db);
      db.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(
        migration.version,
      );
    }
  }).immediate();
}
