import { describe, expect, it } from 'vitest';
import { lessons } from './curriculum';
import {
  emptyProgress,
  isUnlocked,
  loadProgress,
  markMastered,
  markPracticed,
  parseProgress,
  PROGRESS_KEY,
  saveProgress,
} from './progress';

const first = lessons[0]!.id;
const second = lessons[1]!.id;
const third = lessons[2]!.id;

describe('single-learner progress', () => {
  it('only unlocks the first lesson at the start', () => {
    const empty = emptyProgress();
    expect(isUnlocked(empty, first)).toBe(true);
    expect(isUnlocked(empty, second)).toBe(false);
    expect(isUnlocked(empty, 'unknown')).toBe(false);
    expect(markMastered(empty, first)).toBe(empty);
    expect(markPracticed(empty, second)).toBe(empty);
  });

  it('distinguishes practice and mastery and unlocks in order', () => {
    const practiced = markPracticed(emptyProgress(), first);
    expect(practiced.practiced).toEqual([first]);
    expect(practiced.mastered).toEqual([]);
    expect(isUnlocked(practiced, second)).toBe(false);
    expect(markPracticed(practiced, first)).toBe(practiced);
    const mastered = markMastered(practiced, first);
    expect(mastered.mastered).toEqual([first]);
    expect(isUnlocked(mastered, second)).toBe(true);
    expect(isUnlocked(mastered, third)).toBe(false);
    expect(markMastered(mastered, first)).toBe(mastered);
    expect(markMastered(mastered, second)).toBe(mastered);
    expect(markPracticed(mastered, first)).toBe(mastered);
  });

  it('round-trips stored progress, without touching unrelated storage', () => {
    const entries = new Map([['other-app', 'untouched']]);
    const storage = () => ({
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => {
        entries.set(key, value);
      },
    });
    expect(loadProgress(storage)).toEqual({
      progress: emptyProgress(),
      status: 'ok',
    });
    const mastered = markMastered(markPracticed(emptyProgress(), first), first);
    expect(saveProgress(mastered, storage)).toBe('ok');
    expect(loadProgress(storage)).toEqual({ progress: mastered, status: 'ok' });
    expect(entries.get('other-app')).toBe('untouched');
    expect(saveProgress(emptyProgress(), storage)).toBe('ok');
    expect(loadProgress(storage).progress).toEqual(emptyProgress());
    expect(entries.has(PROGRESS_KEY)).toBe(true);
  });

  it('rejects malformed, unsupported and impossible progress', () => {
    for (const raw of [
      '{',
      'null',
      '[]',
      '{}',
      JSON.stringify({ ...emptyProgress(), version: 2 }),
      JSON.stringify({ ...emptyProgress(), practiced: [second] }),
      JSON.stringify({ ...emptyProgress(), practiced: [first, second] }),
      JSON.stringify({ ...emptyProgress(), mastered: [first] }),
      JSON.stringify({
        ...emptyProgress(),
        practiced: [first],
        mastered: [second],
      }),
      JSON.stringify({ ...emptyProgress(), practiced: [first, first] }),
      JSON.stringify({ ...emptyProgress(), practiced: 'first' }),
    ])
      expect(parseProgress(raw)).toBeNull();
    expect(
      loadProgress(() => ({
        getItem: () => 'bad',
        setItem: () => {
          throw new Error('must not write');
        },
      })),
    ).toEqual({ progress: emptyProgress(), status: 'invalid' });
  });

  it('preserves the previously saved three-lesson prefix and unlocks lesson four', () => {
    const oldIds = [
      'values-and-expressions',
      'conditions-and-boolean-logic',
      'functions-and-parameters',
    ];
    const saved = { version: 1, practiced: oldIds, mastered: oldIds };
    const restored = parseProgress(JSON.stringify(saved));
    expect(restored).toEqual(saved);
    expect(isUnlocked(restored!, 'arrays-and-iteration')).toBe(true);
    expect(isUnlocked(restored!, 'object-shapes-and-interfaces')).toBe(false);
    const continued = markMastered(
      markPracticed(restored!, 'arrays-and-iteration'),
      'arrays-and-iteration',
    );
    expect(continued.mastered).toEqual([...oldIds, 'arrays-and-iteration']);
    expect(parseProgress(JSON.stringify(continued))).toEqual(continued);
  });

  it('handles unavailable storage', () => {
    const unavailable = () => {
      throw new Error('denied');
    };
    expect(loadProgress(unavailable)).toEqual({
      progress: emptyProgress(),
      status: 'unavailable',
    });
    expect(saveProgress(emptyProgress(), unavailable)).toBe('unavailable');
    expect(
      saveProgress(emptyProgress(), () => ({
        getItem: () => null,
        setItem: () => {
          throw new Error('quota');
        },
      })),
    ).toBe('unavailable');
  });
});
