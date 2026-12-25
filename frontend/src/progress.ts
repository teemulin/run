import { LESSON_IDS } from '../../shared/lesson-ids';
import { emptyProgress, parseProgress } from '../../shared/progress-model';
import type { Progress } from '../../shared/progress-model';
export { emptyProgress, parseProgress } from '../../shared/progress-model';
export type { Progress, ReviewRecord } from '../../shared/progress-model';

export type StorageStatus = 'ok' | 'invalid' | 'unavailable';
type StorageAccess = () => Pick<Storage, 'getItem' | 'setItem'>;

export const PROGRESS_KEY = 'run:progress';
export function loadProgress(
  getStorage: StorageAccess = () => window.localStorage,
): {
  progress: Progress;
  status: StorageStatus;
} {
  try {
    const raw = getStorage().getItem(PROGRESS_KEY);
    if (raw === null) return { progress: emptyProgress(), status: 'ok' };
    const progress = parseProgress(raw);
    return progress
      ? { progress, status: 'ok' }
      : { progress: emptyProgress(), status: 'invalid' };
  } catch {
    return { progress: emptyProgress(), status: 'unavailable' };
  }
}

export function saveProgress(
  progress: Progress,
  getStorage: StorageAccess = () => window.localStorage,
): StorageStatus {
  try {
    getStorage().setItem(PROGRESS_KEY, JSON.stringify(progress));
    return 'ok';
  } catch {
    return 'unavailable';
  }
}

export function isUnlocked(progress: Progress, id: string): boolean {
  const index = LESSON_IDS.findIndex((lessonId) => lessonId === id);
  return index >= 0 && index <= progress.mastered.length;
}

export function markPracticed(progress: Progress, id: string): Progress {
  if (!isUnlocked(progress, id) || progress.practiced.includes(id))
    return progress;
  return { ...progress, practiced: [...progress.practiced, id] };
}

export function markMastered(progress: Progress, id: string): Progress {
  if (
    !isUnlocked(progress, id) ||
    !progress.practiced.includes(id) ||
    progress.mastered.includes(id)
  )
    return progress;
  return { ...progress, mastered: [...progress.mastered, id] };
}
