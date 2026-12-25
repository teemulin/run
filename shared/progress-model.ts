import { LESSON_IDS } from './lesson-ids.js';

export type ReviewRecord = { lessonId: string; correct: boolean };

export type Progress = {
  version: 1;
  practiced: string[];
  mastered: string[];
  reviews?: ReviewRecord[];
};

export function emptyProgress(): Progress {
  return { version: 1, practiced: [], mastered: [] };
}

export function validateProgress(value: unknown): Progress | null {
  try {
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
        ids.length <= LESSON_IDS.length &&
        Array.from(ids).every((id, index) => id === LESSON_IDS[index])
      );
    }
    if (
      !prefix(practiced) ||
      !prefix(mastered) ||
      mastered.length > practiced.length ||
      practiced.length > mastered.length + 1
    )
      return null;
    const progress: Progress = {
      version: 1,
      practiced: Array.from(practiced),
      mastered: Array.from(mastered),
    };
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

export function parseProgress(raw: string): Progress | null {
  try {
    return validateProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}
