import { lessons } from './curriculum';

export type ReviewRecord = { lessonId: string; correct: boolean };

export type Progress = {
  version: 1;
  practiced: string[];
  mastered: string[];
  reviews?: ReviewRecord[];
};

export type StorageStatus = 'ok' | 'invalid' | 'unavailable';
type StorageAccess = () => Pick<Storage, 'getItem' | 'setItem'>;

export const PROGRESS_KEY = 'run:progress';
const lessonIds = lessons.map((lesson) => lesson.id);

export function emptyProgress(): Progress {
  return { version: 1, practiced: [], mastered: [] };
}

export function parseProgress(raw: string): Progress | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (
      !value ||
      typeof value !== 'object' ||
      !('version' in value) ||
      value.version !== 1 ||
      !('practiced' in value) ||
      !('mastered' in value)
    )
      return null;
    const { practiced, mastered } = value;
    function prefix(ids: unknown): ids is string[] {
      return (
        Array.isArray(ids) &&
        ids.length <= lessonIds.length &&
        ids.every((id, index) => id === lessonIds[index])
      );
    }
    if (
      !prefix(practiced) ||
      !prefix(mastered) ||
      mastered.length > practiced.length ||
      practiced.length > mastered.length + 1
    )
      return null;
    const progress: Progress = { version: 1, practiced, mastered };
    if ('reviews' in value) {
      if (!Array.isArray(value.reviews)) return null;
      const records: ReviewRecord[] = [];
      const seen = new Set<string>();
      for (const record of value.reviews) {
        if (
          !record ||
          typeof record !== 'object' ||
          typeof record.lessonId !== 'string' ||
          typeof record.correct !== 'boolean' ||
          !mastered.includes(record.lessonId) ||
          seen.has(record.lessonId)
        )
          return null;
        seen.add(record.lessonId);
        records.push({ lessonId: record.lessonId, correct: record.correct });
      }
      progress.reviews = records;
    }
    return progress;
  } catch {
    return null;
  }
}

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
  const index = lessonIds.indexOf(id);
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
