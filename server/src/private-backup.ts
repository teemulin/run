import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import {
  closeSync,
  constants,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  unlinkSync,
} from 'node:fs';
import { join } from 'node:path';
import { CURRENT_SCHEMA_VERSION, migrate } from './migrations.js';
import {
  acquireDataLock,
  assertPrivate,
  privateDatabasePath,
} from './private-data.js';
import type { ProgressSnapshot } from './progress-store.js';
import { parseStoredSnapshot } from './sqlite-progress-store.js';

const BACKUP_NAME =
  /^progress-[0-9]{8}T[0-9]{9}Z-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.sqlite$/;
const SIDECARS = ['-journal', '-wal', '-shm'];

function exists(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

function backupsDirectory(directory: string): string {
  assertPrivate(directory, true);
  const backups = join(directory, 'backups');
  try {
    mkdirSync(backups, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  assertPrivate(backups, true);
  return backups;
}

function snapshot(db: Database.Database): ProgressSnapshot {
  db.pragma('trusted_schema = OFF');
  if (db.pragma('integrity_check', { simple: true }) !== 'ok')
    throw new Error('Invalid SQLite integrity');
  const versions = db
    .prepare('SELECT version FROM schema_migrations ORDER BY version')
    .pluck()
    .all();
  if (
    versions.length !== CURRENT_SCHEMA_VERSION ||
    versions.some((version, index) => version !== index + 1)
  )
    throw new Error('Unsupported backup schema');
  const rows = db
    .prepare('SELECT slot, revision, payload FROM progress_snapshot')
    .all();
  if (rows.length !== 1 || (rows[0] as { slot?: unknown }).slot !== 1)
    throw new Error('Invalid stored progress row');
  return parseStoredSnapshot(rows[0]);
}

function readOnlySnapshot(path: string): ProgressSnapshot {
  const db = new Database(path, { readonly: true, fileMustExist: true });
  try {
    return snapshot(db);
  } finally {
    db.close();
  }
}

function requireStandaloneBackup(path: string) {
  assertPrivate(path, false);
  if (SIDECARS.some((suffix) => exists(path + suffix)))
    throw new Error('Backup must be a standalone SQLite file');
  // Refuse WAL-mode or non-SQLite headers before a read-only connection can
  // create sidecars. Generated backups are converted to DELETE journal mode.
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const header = Buffer.alloc(20);
    if (
      readSync(fd, header, 0, header.length, 0) !== header.length ||
      header.subarray(0, 16).toString('ascii') !== 'SQLite format 3\0' ||
      header[18] !== 1 ||
      header[19] !== 1
    )
      throw new Error('Backup must be a standalone SQLite file');
  } finally {
    closeSync(fd);
  }
}

// Caller holds the same exclusive lock as the service. SQLite's backup API
// captures a transactionally consistent database, including committed WAL data.
async function makeBackup(directory: string): Promise<string> {
  const source = privateDatabasePath(directory, false);
  const backups = backupsDirectory(directory);
  const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
  const name = `progress-${timestamp}-${randomUUID()}.sqlite`;
  const destination = join(backups, name);
  const db = new Database(source, { readonly: true, fileMustExist: true });
  let created = false;
  try {
    const expected = snapshot(db);
    closeSync(openSync(destination, 'wx', 0o600));
    created = true;
    await db.backup(destination);
    // SQLite can preserve WAL mode in a native backup. Normalize our newly
    // created destination before reopening it read-only or publishing success.
    assertPrivate(destination, false);
    for (const suffix of SIDECARS) {
      if (exists(destination + suffix))
        assertPrivate(destination + suffix, false);
    }
    const standalone = new Database(destination, { fileMustExist: true });
    try {
      if (
        standalone.pragma('journal_mode = DELETE', { simple: true }) !==
        'delete'
      )
        throw new Error('Could not make standalone backup');
    } finally {
      standalone.close();
    }
    requireStandaloneBackup(destination);
    const copied = readOnlySnapshot(destination);
    requireStandaloneBackup(destination);
    if (JSON.stringify(copied) !== JSON.stringify(expected))
      throw new Error('Backup verification failed');
    return name;
  } catch (error) {
    if (created) {
      for (const suffix of [...SIDECARS, '']) {
        if (exists(destination + suffix)) unlinkSync(destination + suffix);
      }
    }
    throw error;
  } finally {
    db.close();
  }
}

export async function backupProgress(directory: string): Promise<string> {
  const release = acquireDataLock(directory);
  try {
    return await makeBackup(directory);
  } finally {
    release();
  }
}

export async function restoreProgress(
  directory: string,
  name: string,
): Promise<string | null> {
  if (!BACKUP_NAME.test(name)) throw new Error('Invalid backup name');
  const release = acquireDataLock(directory);
  try {
    const source = join(backupsDirectory(directory), name);
    requireStandaloneBackup(source);
    const saved = readOnlySnapshot(source);
    requireStandaloneBackup(source);
    if (saved.revision === Number.MAX_SAFE_INTEGER)
      throw new Error('Progress revision exhausted');
    const livePath = join(directory, 'progress.sqlite');
    const hadDatabase = exists(livePath);
    if (!hadDatabase && SIDECARS.some((suffix) => exists(livePath + suffix)))
      throw new Error('Existing SQLite sidecars require manual recovery');
    // Never overwrite an unreadable or corrupt live database. For restoration
    // into an existing database, retain its verified pre-restore snapshot first.
    const safety = hadDatabase ? await makeBackup(directory) : null;
    const path = privateDatabasePath(directory);
    const db = new Database(path, { fileMustExist: true });
    try {
      if (!hadDatabase) migrate(db);
      db.transaction(() => {
        const current = snapshot(db);
        const revision = Math.max(current.revision, saved.revision);
        if (revision === Number.MAX_SAFE_INTEGER)
          throw new Error('Progress revision exhausted');
        const result = db
          .prepare(
            'UPDATE progress_snapshot SET revision = ?, payload = ? WHERE slot = 1 AND revision = ?',
          )
          .run(revision + 1, JSON.stringify(saved.progress), current.revision);
        if (result.changes !== 1)
          throw new Error('Restore did not update one row');
        const restored = snapshot(db);
        if (
          restored.revision !== revision + 1 ||
          JSON.stringify(restored.progress) !== JSON.stringify(saved.progress)
        )
          throw new Error('Restore verification failed');
      }).immediate();
    } finally {
      db.close();
    }
    return safety;
  } finally {
    release();
  }
}
