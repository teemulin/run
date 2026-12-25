import type { Progress } from '../../shared/progress-model.js';

export type ProgressSnapshot = { revision: number; progress: Progress };
export type SaveResult =
  | { kind: 'saved'; snapshot: ProgressSnapshot }
  | { kind: 'conflict'; snapshot: ProgressSnapshot };

// Async interface keeps the application independent of the database driver.
// A stale revision must never overwrite a newer snapshot.
export interface ProgressStore {
  load(): Promise<ProgressSnapshot>;
  compareAndSet(
    expectedRevision: number,
    progress: Progress,
  ): Promise<SaveResult>;
  close(): Promise<void>;
}
