import { describe, expect, it, vi } from 'vitest';
import { emptyProgress } from './progress';
import { LESSON_IDS } from '../../shared/lesson-ids';
import {
  equalProgress,
  parseSnapshot,
  putProgress,
  readDraft,
  storeDraft,
} from './shared-progress';

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

describe('shared progress validation and tab recovery', () => {
  it('validates monotonic revisions and known progress', () => {
    const snapshot = { revision: 3, progress: emptyProgress() };
    expect(parseSnapshot(snapshot)).toEqual(snapshot);
    expect(parseSnapshot({ ...snapshot, revision: -1 })).toBeNull();
    expect(parseSnapshot({ ...snapshot, revision: 0.1 })).toBeNull();
    expect(parseSnapshot({ ...snapshot, progress: { version: 2 } })).toBeNull();
    expect(equalProgress(snapshot.progress, emptyProgress())).toBe(true);
  });

  it('persists a pending snapshot independently and clears only explicitly', () => {
    const local = storage();
    const draft = { revision: 3, progress: emptyProgress() };
    local.setItem('run:progress', 'local-preview');
    expect(readDraft(() => local)).toEqual({ draft: null, status: 'ok' });
    expect(storeDraft(draft, () => local)).toBe(true);
    expect(readDraft(() => local)).toEqual({ draft, status: 'ok' });
    expect(storeDraft(null, () => local)).toBe(true);
    expect(readDraft(() => local)).toEqual({ draft: null, status: 'ok' });
    expect(local.getItem('run:progress')).toBe('local-preview');
  });

  it('preserves unreadable draft and detects unavailable storage', () => {
    const local = storage();
    local.setItem('run:shared-pending', 'broken');
    expect(readDraft(() => local)).toEqual({ draft: null, status: 'invalid' });
    expect(local.getItem('run:shared-pending')).toBe('broken');
    const unavailable = () => {
      throw new Error('Storage disabled');
    };
    expect(readDraft(unavailable)).toEqual({
      draft: null,
      status: 'unavailable',
    });
    expect(
      storeDraft({ revision: 0, progress: emptyProgress() }, unavailable),
    ).toBe(false);
  });
});

it('rejects a successful response with the wrong revision or mismatched progress', async () => {
  const draft = { revision: 3, progress: emptyProgress() };
  const incorrect = [
    { revision: 5, progress: emptyProgress() },
    {
      revision: 4,
      progress: { version: 1, practiced: [LESSON_IDS[0]], mastered: [] },
    },
  ];
  try {
    for (const response of incorrect) {
      vi.stubGlobal(
        'fetch',
        vi.fn(
          async () => new Response(JSON.stringify(response), { status: 200 }),
        ),
      );
      await expect(putProgress(draft)).rejects.toThrow();
    }
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ revision: 4, progress: emptyProgress() }),
            { status: 200 },
          ),
      ),
    );
    await expect(putProgress(draft)).resolves.toEqual({
      kind: 'saved',
      snapshot: { revision: 4, progress: emptyProgress() },
    });
  } finally {
    vi.unstubAllGlobals();
  }
});
