import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { emptyProgress } from '../../shared/progress-model.js';
import type { Progress } from '../../shared/progress-model.js';
import { LESSON_IDS } from '../../shared/lesson-ids.js';
import { backupProgress, restoreProgress } from './private-backup.js';
import {
  acquireDataLock,
  initializePassword,
  passwordPath,
  privateDataDirectory,
  privateDatabasePath,
} from './private-data.js';
import { openSqliteProgressStore } from './sqlite-progress-store.js';

const completed: Progress = {
  version: 1,
  practiced: [LESSON_IDS[0]],
  mastered: [LESSON_IDS[0]],
  reviews: [{ lessonId: LESSON_IDS[0], correct: false }],
};

function fixture() {
  const home = mkdtempSync(join(tmpdir(), 'run-backup-test-'));
  const directory = privateDataDirectory(home);
  return {
    home,
    directory,
    backups: join(directory, 'backups'),
    cleanup: () => rmSync(home, { recursive: true, force: true }),
  };
}

async function save(directory: string, revision: number, progress: Progress) {
  const store = openSqliteProgressStore(privateDatabasePath(directory));
  try {
    assert.equal((await store.compareAndSet(revision, progress)).kind, 'saved');
  } finally {
    await store.close();
  }
}

async function load(path: string) {
  const store = openSqliteProgressStore(path);
  try {
    return await store.load();
  } finally {
    await store.close();
  }
}

test('verified SQLite backup and restore preserve progress, prior snapshot, owner hash and monotonic revision', async () => {
  const f = fixture();
  try {
    initializePassword(f.directory, 'synthetic-hash-not-used-for-auth');
    const password = readFileSync(passwordPath(f.directory));
    await save(f.directory, 0, completed);
    const name = await backupProgress(f.directory);
    const target = join(f.backups, name);
    const bytes = readFileSync(target);
    assert.equal(statSync(f.backups).mode & 0o777, 0o700);
    assert.equal(statSync(target).mode & 0o777, 0o600);
    const backup = new Database(target, { readonly: true });
    try {
      assert.deepEqual(
        backup.prepare('SELECT revision, payload FROM progress_snapshot').get(),
        { revision: 1, payload: JSON.stringify(completed) },
      );
    } finally {
      backup.close();
    }
    await save(f.directory, 1, emptyProgress());
    const safety = await restoreProgress(f.directory, name);
    assert(safety);
    assert.notEqual(safety, name);
    assert.deepEqual(await load(privateDatabasePath(f.directory)), {
      revision: 3,
      progress: completed,
    });
    assert.deepEqual(await load(join(f.backups, safety)), {
      revision: 2,
      progress: emptyProgress(),
    });
    assert.deepEqual(readFileSync(target), bytes);
    assert.deepEqual(readFileSync(passwordPath(f.directory)), password);
    const store = openSqliteProgressStore(privateDatabasePath(f.directory));
    try {
      assert.equal(
        (await store.compareAndSet(2, emptyProgress())).kind,
        'conflict',
      );
    } finally {
      await store.close();
    }
  } finally {
    f.cleanup();
  }
});

test('restore can recover a missing database without restoring an old revision or password', async () => {
  const f = fixture();
  try {
    await save(f.directory, 0, completed);
    const name = await backupProgress(f.directory);
    rmSync(privateDatabasePath(f.directory)); // disposable test database only
    assert.equal(await restoreProgress(f.directory, name), null);
    assert.deepEqual(await load(privateDatabasePath(f.directory)), {
      revision: 2,
      progress: completed,
    });
    assert.equal(existsSync(passwordPath(f.directory)), false);
    assert.equal(readdirSync(f.backups).length, 1);
  } finally {
    f.cleanup();
  }
});

test('unsafe backup paths, permissions, sidecars and malformed snapshots are rejected without touching live progress', async () => {
  const f = fixture();
  try {
    await save(f.directory, 0, completed);
    const name = await backupProgress(f.directory);
    const path = join(f.backups, name);
    const livePath = privateDatabasePath(f.directory);
    const before = readFileSync(livePath);
    const bytes = readFileSync(path);
    for (const invalid of [
      '../' + name,
      path,
      'progress.sqlite',
      name + '.bak',
    ])
      await assert.rejects(restoreProgress(f.directory, invalid));
    chmodSync(path, 0o644);
    await assert.rejects(restoreProgress(f.directory, name));
    chmodSync(path, 0o600);
    const extraLink = join(f.directory, 'extra-link');
    linkSync(path, extraLink);
    await assert.rejects(restoreProgress(f.directory, name));
    rmSync(extraLink);
    writeFileSync(path + '-wal', 'not a standalone backup', { mode: 0o600 });
    await assert.rejects(restoreProgress(f.directory, name));
    rmSync(path + '-wal');
    rmSync(path);
    symlinkSync(livePath, path);
    await assert.rejects(restoreProgress(f.directory, name));
    rmSync(path);
    writeFileSync(path, bytes, { mode: 0o600 });
    const db = new Database(path);
    try {
      db.prepare('UPDATE progress_snapshot SET payload = ?').run('{bad');
    } finally {
      db.close();
    }
    await assert.rejects(restoreProgress(f.directory, name));
    writeFileSync(path, bytes);
    const badSchema = new Database(path);
    try {
      badSchema
        .prepare('INSERT INTO schema_migrations (version) VALUES (99)')
        .run();
    } finally {
      badSchema.close();
    }
    await assert.rejects(restoreProgress(f.directory, name));
    assert.deepEqual(readFileSync(livePath), before);
    assert.equal(readdirSync(f.backups).length, 1);
    assert.equal(existsSync(join(f.directory, 'database.lock')), false);
  } finally {
    f.cleanup();
  }
});

test('missing, corrupt and unsafe live database or backup directory fail closed', async () => {
  const f = fixture();
  try {
    await assert.rejects(backupProgress(f.directory));
    assert.equal(existsSync(join(f.directory, 'progress.sqlite')), false);
    await save(f.directory, 0, completed);
    const name = await backupProgress(f.directory);
    const live = privateDatabasePath(f.directory);
    writeFileSync(live, 'not a SQLite database');
    const corrupt = readFileSync(live);
    await assert.rejects(restoreProgress(f.directory, name));
    await assert.rejects(backupProgress(f.directory));
    assert.deepEqual(readFileSync(live), corrupt);
    assert.equal(readdirSync(f.backups).length, 1);
    rmSync(f.backups, { recursive: true });
    const outside = join(f.home, 'elsewhere');
    mkdirSync(outside, { mode: 0o700 });
    symlinkSync(outside, f.backups);
    await assert.rejects(restoreProgress(f.directory, name));
    assert.deepEqual(readdirSync(outside), []);
  } finally {
    f.cleanup();
  }
});

test('actual CLI rejects unconfirmed restore, backs up and restores only when service lock is free', async () => {
  const f = fixture();
  const cli = fileURLToPath(new URL('./index.js', import.meta.url));
  const env = { ...process.env, HOME: f.home };
  const invoke = (...args: string[]) =>
    spawnSync(process.execPath, [cli, ...args], { env, encoding: 'utf8' });
  try {
    await save(f.directory, 0, completed);
    const release = acquireDataLock(f.directory);
    try {
      const blocked = invoke('backup');
      assert.notEqual(blocked.status, 0);
      assert.match(blocked.stderr, /database is in use/);
    } finally {
      release();
    }
    const backedUp = invoke('backup');
    assert.equal(backedUp.status, 0, backedUp.stderr);
    const name = /Backup created: (\S+)/.exec(backedUp.stdout)?.[1];
    assert(name);
    await save(f.directory, 1, emptyProgress());
    assert.notEqual(invoke('restore', name).status, 0);
    assert.equal((await load(privateDatabasePath(f.directory))).revision, 2);
    const lock = acquireDataLock(f.directory);
    try {
      assert.notEqual(invoke('restore', name, '--confirm').status, 0);
    } finally {
      lock();
    }
    const restored = invoke('restore', name, '--confirm');
    assert.equal(restored.status, 0, restored.stderr);
    assert.match(restored.stdout, /Progress restored\. Pre-restore backup: /);
    assert.deepEqual(await load(privateDatabasePath(f.directory)), {
      revision: 3,
      progress: completed,
    });
  } finally {
    f.cleanup();
  }
});

test('native SQLite backup includes committed WAL data and produces a standalone read-only snapshot', async () => {
  const f = fixture();
  try {
    await save(f.directory, 0, completed);
    const livePath = privateDatabasePath(f.directory);
    const raw = new Database(livePath);
    try {
      assert.equal(raw.pragma('journal_mode = WAL', { simple: true }), 'wal');
      raw.pragma('wal_autocheckpoint = 0');
      raw.prepare('UPDATE progress_snapshot SET revision = 2').run();
      assert(existsSync(livePath + '-wal'));
      const name = await backupProgress(f.directory);
      assert.deepEqual(readdirSync(f.backups), [name]);
      const copy = new Database(join(f.backups, name), { readonly: true });
      try {
        assert.equal(copy.pragma('journal_mode', { simple: true }), 'delete');
        assert.deepEqual(
          copy.prepare('SELECT revision, payload FROM progress_snapshot').get(),
          { revision: 2, payload: JSON.stringify(completed) },
        );
      } finally {
        copy.close();
      }
      assert.deepEqual(readdirSync(f.backups), [name]);
    } finally {
      raw.close();
    }
  } finally {
    f.cleanup();
  }
});
