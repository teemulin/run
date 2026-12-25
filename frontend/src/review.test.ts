import { describe, expect, it } from 'vitest';
import { lessons } from './curriculum';
import { evaluateChoice } from './lesson';
import { diagnosticQuestions, reviewQuestions } from './skill-questions';
import { diagnosticSummary, recordReview, reviewQueue } from './review';
import { emptyProgress, parseProgress } from './progress';
import type { Progress } from './progress';

const first = 'values-and-expressions';
const second = 'conditions-and-boolean-logic';
const third = 'functions-and-parameters';
const original: Progress = {
  version: 1,
  practiced: [first, second, third],
  mastered: [first, second, third],
};

describe('review and diagnostic content', () => {
  it('covers every mastered skill once with distinct authored questions', () => {
    expect(reviewQuestions.map((question) => question.lessonId)).toEqual(
      lessons.map((lesson) => lesson.id),
    );
    expect(diagnosticQuestions).toHaveLength(5);
    const previous = lessons.flatMap((lesson) => [
      lesson.practice,
      ...lesson.checkpoints,
    ]);
    const exercises = [...reviewQuestions, ...diagnosticQuestions].map(
      (question) => question.exercise,
    );
    const all = [...previous, ...exercises];
    expect(new Set(all.map((exercise) => exercise.id)).size).toBe(all.length);
    expect(new Set(all.map((exercise) => exercise.code)).size).toBe(all.length);
    for (const { lessonId, exercise } of [
      ...reviewQuestions,
      ...diagnosticQuestions,
    ]) {
      expect(lessons.some((lesson) => lesson.id === lessonId)).toBe(true);
      expect(exercise.prompt.trim()).not.toBe('');
      expect(exercise.choices).toHaveLength(3);
      expect(new Set(exercise.choices.map((choice) => choice.id)).size).toBe(3);
      expect(new Set(exercise.choices.map((choice) => choice.label)).size).toBe(
        3,
      );
      expect(exercise.choices.filter((choice) => choice.correct)).toHaveLength(
        1,
      );
      expect(
        exercise.choices.every((choice) => choice.explanation.trim()),
      ).toBe(true);
      expect(evaluateChoice(exercise, 'not a choice')).toBeNull();
    }
  });

  it('checks the independently specified answer keys', () => {
    expect(
      [...reviewQuestions, ...diagnosticQuestions].map(
        ({ exercise }) => exercise.choices.find((choice) => choice.correct)?.id,
      ),
    ).toEqual([
      'correct',
      'strict',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
    ]);
  });
});

describe('review queue', () => {
  it('excludes locked and merely practiced lessons', () => {
    expect(reviewQueue(emptyProgress())).toEqual([]);
    expect(reviewQueue({ ...emptyProgress(), practiced: [first] })).toEqual([]);
    expect(recordReview(original, 'arrays-and-iteration', false)).toBe(
      original,
    );
  });

  it('prioritizes missed, then unreviewed, then oldest correct skills', () => {
    expect(reviewQueue(original).map((entry) => entry.lessonId)).toEqual([
      first,
      second,
      third,
    ]);
    const checked = recordReview(original, first, true);
    const missed = recordReview(checked, third, false);
    expect(reviewQueue(missed)).toEqual([
      { lessonId: third, status: 'Needs review' },
      { lessonId: second, status: 'New review' },
      { lessonId: first, status: 'Reviewed' },
    ]);
    const recovered = recordReview(missed, third, true);
    expect(reviewQueue(recovered).map((entry) => entry.lessonId)).toEqual([
      second,
      first,
      third,
    ]);
    expect(recovered.mastered).toEqual(original.mastered);
    expect(recovered.practiced).toEqual(original.practiced);
    expect(original.reviews).toBeUndefined();
    expect(parseProgress(JSON.stringify(recovered))).toEqual(recovered);
  });

  it('validates optional saved review records without requiring them in legacy data', () => {
    expect(parseProgress(JSON.stringify(original))).toEqual(original);
    for (const reviews of [
      null,
      {},
      [{ lessonId: first, correct: 'yes' }],
      [{ lessonId: 'arrays-and-iteration', correct: true }],
      [
        { lessonId: first, correct: true },
        { lessonId: first, correct: false },
      ],
    ])
      expect(
        parseProgress(JSON.stringify({ ...original, reviews })),
      ).toBeNull();
  });
});

describe('optional diagnostic', () => {
  it('recommends an available gap or the next unlocked lesson without changing progress', () => {
    const answers = [
      { lessonId: first, correct: true },
      { lessonId: third, correct: false },
      { lessonId: 'unions-and-narrowing', correct: false },
    ];
    expect(diagnosticSummary(answers, original)).toEqual({
      correct: 1,
      gaps: [third, 'unions-and-narrowing'],
      recommendation: third,
    });
    expect(diagnosticSummary(answers, emptyProgress()).recommendation).toBe(
      first,
    );
    expect(original.mastered).toEqual([first, second, third]);
    expect(original.reviews).toBeUndefined();
  });
});
