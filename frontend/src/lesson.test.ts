import { describe, expect, it } from 'vitest';
import { evaluateChoice, firstLesson } from './lesson';

describe('first lesson', () => {
  it('has exactly one correct and three distinct choices', () => {
    expect(firstLesson.choices.filter((choice) => choice.correct)).toHaveLength(
      1,
    );
    expect(new Set(firstLesson.choices.map((choice) => choice.id)).size).toBe(
      3,
    );
  });

  it('checks a correct answer with an explanation', () => {
    expect(evaluateChoice(firstLesson, 'multiply')).toMatchObject({
      correct: true,
    });
    expect(evaluateChoice(firstLesson, 'multiply')?.explanation).toContain(
      '36',
    );
  });

  it('provides specific feedback for incorrect answers', () => {
    expect(evaluateChoice(firstLesson, 'add')).toMatchObject({
      correct: false,
    });
    expect(evaluateChoice(firstLesson, 'text')).toMatchObject({
      correct: false,
    });
  });

  it('rejects unknown and empty IDs', () => {
    expect(evaluateChoice(firstLesson, 'unknown')).toBeNull();
    expect(evaluateChoice(firstLesson, '')).toBeNull();
  });
});
