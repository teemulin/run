import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { emptyProgress } from '../../shared/progress-model.js';
import type { Progress } from '../../shared/progress-model.js';
import { openSqliteProgressStore } from './sqlite-progress-store.js';

const first = 'values-and-expressions';
const second = 'conditions-and-boolean-logic';
const practiced: Progress = { version: 1, practiced: [first], mastered: [] };
const mastered: Progress = {
  version: 1,
  practiced: [first],
  mastered: [first],
  reviews: [{ lessonId: first, correct: false }],
};

function temporaryDatabase() {
  const directory = mkdtempSync(join(tmpdir(), 'run-db-test-'));
  return {
    path: join(directory, 'progress.sqlite'),
    cleanup: () => rmSync(directory, { recursive: true, force: true }),
  };
}

test('migrates a new file, persists progress across close/reopen and does not rerun migrations', async () => {
  const fixture = temporaryDatabase();
  try {
    const initial = openSqliteProgressStore(fixture.path);
    try {
      assert.deepEqual(await initial.load(), {
        revision: 0,
        progress: emptyProgress(),
      });
      assert.deepEqual(await initial.compareAndSet(0, mastered), {
        kind: 'saved',
        snapshot: { revision: 1, progress: mastered },
      });
    } finally {
      await initial.close();
    }

    const reopened = openSqliteProgressStore(fixture.path);
    try {
      assert.deepEqual(await reopened.load(), {
        revision: 1,
        progress: mastered,
      });
      assert.deepEqual(await reopened.compareAndSet(1, emptyProgress()), {
        kind: 'saved',
        snapshot: { revision: 2, progress: emptyProgress() },
      });
    } finally {
      await reopened.close();
    }

    const raw = new Database(fixture.path, { readonly: true });
    try {
      assert.deepEqual(
        raw.prepare('SELECT version FROM schema_migrations').pluck().all(),
        [1],
      );
    } finally {
      raw.close();
    }
  } finally {
    fixture.cleanup();
  }
});

test('two connections cannot overwrite a more recent snapshot with a stale revision', async () => {
  const fixture = temporaryDatabase();
  const one = openSqliteProgressStore(fixture.path);
  const two = openSqliteProgressStore(fixture.path);
  try {
    const a = await one.load();
    const b = await two.load();
    assert.equal(a.revision, b.revision);
    assert.equal(
      (await one.compareAndSet(a.revision, practiced)).kind,
      'saved',
    );
    assert.deepEqual(await two.compareAndSet(b.revision, emptyProgress()), {
      kind: 'conflict',
      snapshot: { revision: 1, progress: practiced },
    });
    assert.equal((await two.compareAndSet(1, mastered)).kind, 'saved');
    assert.deepEqual(await one.load(), { revision: 2, progress: mastered });
  } finally {
    await one.close();
    await two.close();
    fixture.cleanup();
  }
});

test('invalid inputs never alter persisted state', async () => {
  const store = openSqliteProgressStore(':memory:');
  try {
    await store.compareAndSet(0, mastered);
    const sparse = [first, second];
    delete sparse[1];
    for (const invalid of [
      { ...mastered, version: 2 },
      { ...mastered, mastered: [second] },
      { ...mastered, reviews: [{ lessonId: second, correct: true }] },
      { ...mastered, practiced: sparse },
    ]) {
      await assert.rejects(
        store.compareAndSet(1, invalid as Progress),
        /Invalid progress payload/,
      );
    }
    for (const revision of [-1, 0.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
      await assert.rejects(
        store.compareAndSet(revision, practiced),
        /Invalid expected revision/,
      );
    }
    assert.deepEqual(await store.load(), { revision: 1, progress: mastered });
  } finally {
    await store.close();
  }
});

test('rejects unknown database migration versions and does not reset existing data', async () => {
  const fixture = temporaryDatabase();
  try {
    const store = openSqliteProgressStore(fixture.path);
    try {
      await store.compareAndSet(0, mastered);
    } finally {
      await store.close();
    }
    const raw = new Database(fixture.path);
    try {
      raw.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(99);
    } finally {
      raw.close();
    }
    assert.throws(
      () => openSqliteProgressStore(fixture.path),
      /Unsupported or inconsistent database schema version/,
    );
    const check = new Database(fixture.path, { readonly: true });
    try {
      assert.equal(
        check
          .prepare('SELECT payload FROM progress_snapshot WHERE slot = 1')
          .pluck()
          .get(),
        JSON.stringify(mastered),
      );
    } finally {
      check.close();
    }
  } finally {
    fixture.cleanup();
  }
});

test('corrupt persisted payload is rejected without replacing the original', async () => {
  const fixture = temporaryDatabase();
  try {
    const store = openSqliteProgressStore(fixture.path);
    await store.close();
    const raw = new Database(fixture.path);
    try {
      raw
        .prepare('UPDATE progress_snapshot SET payload = ? WHERE slot = 1')
        .run('invalid-json');
    } finally {
      raw.close();
    }
    assert.throws(
      () => openSqliteProgressStore(fixture.path),
      /Invalid stored progress payload/,
    );
    const check = new Database(fixture.path, { readonly: true });
    try {
      assert.equal(
        check.prepare('SELECT payload FROM progress_snapshot').pluck().get(),
        'invalid-json',
      );
    } finally {
      check.close();
    }
  } finally {
    fixture.cleanup();
  }
});
