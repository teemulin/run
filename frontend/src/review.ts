import type { Progress } from './progress';
import { lessons } from './curriculum';

export type ReviewEntry = {
  lessonId: string;
  status: 'Needs review' | 'New review' | 'Reviewed';
};

// Records run oldest to newest. Incorrect answers take priority, followed by
// unreviewed skills and then previously correct answers, oldest first.
export function reviewQueue(progress: Progress): ReviewEntry[] {
  const records = progress.reviews ?? [];
  const mastered = new Set(progress.mastered);
  return [
    ...records
      .filter((record) => mastered.has(record.lessonId) && !record.correct)
      .map((record): ReviewEntry => ({
        lessonId: record.lessonId,
        status: 'Needs review',
      })),
    ...progress.mastered
      .filter((id) => !records.some((record) => record.lessonId === id))
      .map((lessonId): ReviewEntry => ({ lessonId, status: 'New review' })),
    ...records
      .filter((record) => mastered.has(record.lessonId) && record.correct)
      .map((record): ReviewEntry => ({
        lessonId: record.lessonId,
        status: 'Reviewed',
      })),
  ];
}

export function recordReview(
  progress: Progress,
  lessonId: string,
  correct: boolean,
): Progress {
  if (!progress.mastered.includes(lessonId)) return progress;
  return {
    ...progress,
    reviews: [
      ...(progress.reviews ?? []).filter(
        (record) => record.lessonId !== lessonId,
      ),
      { lessonId, correct },
    ],
  };
}

export type DiagnosticAnswer = { lessonId: string; correct: boolean };

export function diagnosticSummary(
  answers: readonly DiagnosticAnswer[],
  progress: Progress,
) {
  const gaps = answers
    .filter((answer) => !answer.correct)
    .map((answer) => answer.lessonId);
  const nextLesson = lessons[progress.mastered.length];
  const availableGap = gaps.find(
    (id) => progress.mastered.includes(id) || id === nextLesson?.id,
  );
  return {
    correct: answers.filter((answer) => answer.correct).length,
    gaps,
    recommendation: availableGap ?? nextLesson?.id ?? null,
  };
}
