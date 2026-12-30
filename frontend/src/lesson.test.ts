import { describe, expect, it } from 'vitest';
import { lessons } from './curriculum';
import { LESSON_IDS } from '../../shared/lesson-ids';
import { evaluateChoice, validateLessons } from './lesson';
import type { Exercise, Lesson } from './lesson';

const first = lessons[0]!;
const practice = first.practice;

describe('curated curriculum', () => {
  it('validates ten distinct lessons with two checkpoints each', () => {
    expect(lessons).toHaveLength(10);
    expect(lessons.map((lesson) => lesson.id)).toEqual([...LESSON_IDS]);
    expect(() => validateLessons(lessons)).not.toThrow();
    for (const lesson of lessons) {
      expect(lesson.checkpoints).toHaveLength(2);
      expect(
        lesson.checkpoints.every(
          (question) => question.code !== lesson.practice.code,
        ),
      ).toBe(true);
    }
  });

  it('evaluates every choice and returns specific feedback', () => {
    for (const lesson of lessons) {
      for (const exercise of [lesson.practice, ...lesson.checkpoints]) {
        for (const choice of exercise.choices) {
          expect(evaluateChoice(exercise, choice.id)).toEqual({
            correct: choice.correct,
            explanation: choice.explanation,
          });
        }
        expect(evaluateChoice(exercise, 'not a choice')).toBeNull();
        expect(evaluateChoice(exercise, '')).toBeNull();
      }
    }
    expect(evaluateChoice(practice, 'multiply')?.explanation).toContain('36');
  });

  it('has the expected answer keys, not only self-consistent flags', () => {
    const expected = [
      'multiply',
      'right',
      'right',
      'pass',
      'false',
      'right',
      'fourteen',
      'right',
      'right',
      'mapped',
      'total',
      'strict',
      'valid',
      'false',
      'correct-shape',
      'number',
      'literal',
      'convert',
      'uppercase',
      'guard',
      'correct-guard',
      'zero',
      'guest',
      'fallback',
      'number',
      'optional-string',
      'correct',
      'inclusive',
      'valid',
      'both-branches',
    ];
    expect(
      lessons
        .flatMap((lesson) => [lesson.practice, ...lesson.checkpoints])
        .map(
          (exercise) => exercise.choices.find((choice) => choice.correct)?.id,
        ),
    ).toEqual(expected);
  });

  it('rejects invalid IDs, duplicate IDs and repeated examples', () => {
    expect(() => validateLessons([{ ...first, id: 'Bad ID' }])).toThrow();
    expect(() => validateLessons([first, first])).toThrow();
    expect(() =>
      validateLessons([
        { ...first, checkpoints: [practice, ...first.checkpoints] },
      ]),
    ).toThrow();
    expect(() =>
      validateLessons([
        {
          ...first,
          checkpoints: [{ ...practice, id: 'new-id' }, ...first.checkpoints],
        },
      ]),
    ).toThrow();
  });

  it('rejects missing checkpoints, empty text and invalid choices', () => {
    const withPractice = (exercise: Exercise): Lesson => ({
      ...first,
      practice: exercise,
    });
    expect(() => validateLessons([{ ...first, checkpoints: [] }])).toThrow();
    expect(() =>
      validateLessons([withPractice({ ...practice, prompt: ' ' })]),
    ).toThrow();
    expect(() =>
      validateLessons([
        withPractice({
          ...practice,
          choices: practice.choices.map((choice) => ({
            ...choice,
            correct: true,
          })),
        }),
      ]),
    ).toThrow();
    expect(() =>
      validateLessons([
        withPractice({
          ...practice,
          choices: [...practice.choices, practice.choices[0]!],
        }),
      ]),
    ).toThrow();
    expect(() =>
      validateLessons([
        withPractice({
          ...practice,
          choices: practice.choices.map((choice) => ({
            ...choice,
            correct: false,
          })),
        }),
      ]),
    ).toThrow();
  });
});

describe('reasoning-first practice data', () => {
  it('requires a nonempty hint on each practice exercise and no hints on checkpoints', () => {
    expect(
      lessons.every((lesson) => Boolean(lesson.practice.hint?.trim())),
    ).toBe(true);
    expect(
      lessons.every((lesson) =>
        lesson.checkpoints.every((question) => question.hint === undefined),
      ),
    ).toBe(true);
    expect(() =>
      validateLessons([{ ...first, practice: { ...practice, hint: ' ' } }]),
    ).toThrow();
    expect(() =>
      validateLessons([
        {
          ...first,
          checkpoints: [
            { ...first.checkpoints[0]!, hint: 'Spoiler' },
            first.checkpoints[1]!,
          ],
        },
      ]),
    ).toThrow();
  });
  it('requires optional self-checks to have a fresh example and meaningful text', () => {
    const withTransfer = lessons.filter(
      (lesson) => lesson.transfer !== undefined,
    );
    expect(withTransfer.map((lesson) => lesson.id)).toEqual([
      'values-and-expressions',
      'arrays-and-iteration',
      'review-and-test-ai-proposal',
    ]);
    for (const lesson of withTransfer) {
      const transfer = lesson.transfer!;
      expect(transfer.prompt.trim()).not.toBe('');
      expect(transfer.exampleAnswer.trim()).not.toBe('');
      expect(
        [lesson.practice, ...lesson.checkpoints].some(
          (exercise) => exercise.code === transfer.code,
        ),
      ).toBe(false);
    }
    expect(() =>
      validateLessons([
        {
          ...first,
          transfer: {
            code: practice.code,
            prompt: 'Explain',
            exampleAnswer: 'Example',
          },
        },
      ]),
    ).toThrow();
    expect(() =>
      validateLessons([
        {
          ...first,
          transfer: {
            code: 'const x = 1;',
            prompt: 'Explain',
            exampleAnswer: '  ',
          },
        },
      ]),
    ).toThrow();
  });
});
