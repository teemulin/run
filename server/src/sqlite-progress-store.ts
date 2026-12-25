import Database from 'better-sqlite3';
import {
  parseProgress,
  validateProgress,
} from '../../shared/progress-model.js';
import type { Progress } from '../../shared/progress-model.js';
import { migrate } from './migrations.js';
import type {
  ProgressSnapshot,
  ProgressStore,
  SaveResult,
} from './progress-store.js';

export function parseStoredSnapshot(row: unknown): ProgressSnapshot {
  if (
    !row ||
    typeof row !== 'object' ||
    !('revision' in row) ||
    typeof row.revision !== 'number' ||
    !Number.isSafeInteger(row.revision) ||
    row.revision < 0 ||
    !('payload' in row) ||
    typeof row.payload !== 'string'
  )
    throw new Error('Invalid stored progress snapshot');
  const progress = parseProgress(row.payload);
  if (!progress) throw new Error('Invalid stored progress payload');
  return { revision: row.revision, progress };
}

// Caller must supply a trusted, private database path. No network service or
// learner-code execution is started by opening this repository.
export function openSqliteProgressStore(filename: string): ProgressStore {
  const db = new Database(filename, { timeout: 5000 });
  try {
    migrate(db);
    const select = db.prepare(
      'SELECT revision, payload FROM progress_snapshot WHERE slot = 1',
    );
    const update = db.prepare(
      'UPDATE progress_snapshot SET revision = revision + 1, payload = ? WHERE slot = 1 AND revision = ?',
    );

    function read(): ProgressSnapshot {
      return parseStoredSnapshot(select.get());
    }

    // Validate the existing row without modifying or replacing bad data.
    read();

    const save = db.transaction(
      (expectedRevision: number, progress: Progress): SaveResult => {
        const current = read();
        if (current.revision !== expectedRevision)
          return { kind: 'conflict', snapshot: current };
        if (current.revision === Number.MAX_SAFE_INTEGER)
          throw new Error('Progress revision exhausted');
        const changed = update.run(
          JSON.stringify(progress),
          expectedRevision,
        ).changes;
        if (changed !== 1)
          throw new Error('Progress write did not affect exactly one row');
        return { kind: 'saved', snapshot: read() };
      },
    );

    return {
      async load() {
        return read();
      },
      async compareAndSet(expectedRevision, progress) {
        if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
          throw new Error('Invalid expected revision');
        }
        const validated = validateProgress(progress);
        if (!validated) throw new Error('Invalid progress payload');
        return save.immediate(expectedRevision, validated);
      },
      async close() {
        db.close();
      },
    };
  } catch (error) {
    db.close();
    throw error;
  }
}
