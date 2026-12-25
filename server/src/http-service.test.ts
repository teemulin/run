import assert from 'node:assert/strict';
import { test } from 'node:test';
import { request } from 'node:http';
import type { IncomingHttpHeaders } from 'node:http';
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  chmodSync,
  symlinkSync,
  statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makePasswordHash, createOwnerAuth } from './auth.js';
import {
  createProgressService,
  loadFrontend,
  parseOrigin,
} from './http-service.js';
import {
  privateDataDirectory,
  privateDatabasePath,
  initializePassword,
  readPassword,
} from './private-data.js';
import { openSqliteProgressStore } from './sqlite-progress-store.js';
import { emptyProgress } from '../../shared/progress-model.js';
import { LESSON_IDS } from '../../shared/lesson-ids.js';

const PASSWORD = 'synthetic-only-test-passphrase';
const ORIGIN = 'https://run.example.test';
const HASH = await makePasswordHash(PASSWORD);

type Reply = { status: number; headers: IncomingHttpHeaders; text: string };
function http(
  port: number,
  path: string,
  method = 'GET',
  data?: unknown,
  cookie?: string,
  overrides: Record<string, string> = {},
): Promise<Reply> {
  const payload = data === undefined ? undefined : JSON.stringify(data);
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          Host: new URL(ORIGIN).host,
          'X-Forwarded-Proto': 'https',
          'X-Run-Request': '1',
          ...(method !== 'GET' && method !== 'HEAD' ? { Origin: ORIGIN } : {}),
          ...(payload !== undefined
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
          ...(cookie ? { Cookie: cookie } : {}),
          ...overrides,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            text: Buffer.concat(chunks).toString('utf8'),
          }),
        );
        res.on('error', reject);
      },
    );
    req.on('error', reject);
    req.end(payload);
  });
}

test('private data is separate, owner-only, and never overwrites an existing password', () => {
  const home = mkdtempSync(join(tmpdir(), 'run-private-'));
  try {
    const directory = privateDataDirectory(home);
    assert.equal(statSync(directory).mode & 0o777, 0o700);
    initializePassword(directory, HASH);
    assert.equal(readPassword(directory), HASH);
    assert.throws(() => initializePassword(directory, 'different'));
    assert.equal(readPassword(directory), HASH);
    const database = privateDatabasePath(directory);
    assert.equal(statSync(database).mode & 0o777, 0o600);
    chmodSync(database, 0o644);
    assert.throws(() => privateDatabasePath(directory));
    chmodSync(database, 0o600);
    symlinkSync(database, database + '-wal');
    assert.throws(() => privateDatabasePath(directory));
    chmodSync(directory, 0o755);
    assert.throws(() => privateDataDirectory(home));
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('owner sessions expire, logout revokes, login attempts are bounded', async () => {
  let now = 1000;
  const auth = createOwnerAuth(HASH, () => now);
  const a = await auth.login(PASSWORD);
  assert.equal(a.kind, 'ok');
  if (a.kind !== 'ok') throw new Error('Login failed');
  const cookie = '__Host-run-session=' + a.token;
  assert.equal(auth.authenticated(cookie), true);
  now += 12 * 60 * 60 * 1000;
  assert.equal(auth.authenticated(cookie), false);
  for (let i = 0; i < 5; i++)
    assert.equal(
      (await auth.login('incorrect-synthetic-password')).kind,
      'invalid',
    );
  assert.equal((await auth.login(PASSWORD)).kind, 'limited');
  now += 60_000;
  const b = await auth.login(PASSWORD);
  if (b.kind !== 'ok') throw new Error('Login after cooldown failed');
  const next = '__Host-run-session=' + b.token;
  auth.logout(next);
  assert.equal(auth.authenticated(next), false);
  assert.notEqual(a.token, b.token);
});

test('actual HTTP service serves only built assets and validates its configured private HTTPS context', async () => {
  assert.throws(() => parseOrigin('http://run.example.test'));
  assert.throws(() => parseOrigin(ORIGIN + '/'));
  const root = mkdtempSync(join(tmpdir(), 'run-assets-'));
  const store = openSqliteProgressStore(':memory:');
  mkdirSync(join(root, 'assets'));
  writeFileSync(
    join(root, 'index.html'),
    '<html><head></head><body>Rún</body></html>',
  );
  writeFileSync(join(root, 'assets', 'index-test.js'), '/* built script */');
  writeFileSync(join(root, 'other.txt'), 'not served');
  const svc = createProgressService({
    origin: ORIGIN,
    passwordHash: HASH,
    store,
    assets: loadFrontend(root),
  });
  const port = await svc.listen(0);
  try {
    const page = await http(port, '/');
    assert.equal(page.status, 200);
    assert.match(page.text, /Rún/);
    assert.match(page.text, /name="run-progress-mode" content="shared"/);
    assert.match(
      String(page.headers['content-security-policy']),
      /frame-ancestors 'none'/,
    );
    assert.equal(page.headers['cache-control'], 'no-store');
    assert.equal((await http(port, '/assets/index-test.js')).status, 200);
    assert.equal((await http(port, '/other.txt')).status, 404);
    assert.equal(
      (
        await http(port, '/', 'GET', undefined, undefined, {
          Host: 'different.example.test',
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await http(port, '/', 'GET', undefined, undefined, {
          'X-Forwarded-Proto': 'http',
        })
      ).status,
      403,
    );
    assert.equal((await http(port, '/api/progress')).status, 401);
    assert.equal(
      (
        await http(port, '/api/session', 'GET', undefined, undefined, {
          'X-Run-Request': '0',
        })
      ).status,
      403,
    );
  } finally {
    await svc.close();
    await store.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('two authenticated devices share real SQLite progress; stale revision cannot overwrite and logout revokes', async () => {
  const home = mkdtempSync(join(tmpdir(), 'run-http-db-'));
  const db = privateDatabasePath(privateDataDirectory(home));
  const store = openSqliteProgressStore(db);
  const svc = createProgressService({
    origin: ORIGIN,
    passwordHash: HASH,
    store,
    assets: new Map(),
  });
  const port = await svc.listen(0);
  async function login() {
    const result = await http(port, '/api/login', 'POST', {
      password: PASSWORD,
    });
    assert.equal(result.status, 200);
    const header = result.headers['set-cookie']?.[0];
    assert.ok(header);
    assert.match(
      header,
      /^__Host-run-session=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200$/,
    );
    const token = header.split(';')[0];
    assert.ok(token);
    return token;
  }
  try {
    assert.equal(
      (
        await http(
          port,
          '/api/login',
          'POST',
          { password: PASSWORD },
          undefined,
          { Origin: 'https://different.example.test' },
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await http(port, '/api/login', 'POST', {
          password: 'incorrect-synthetic-password',
        })
      ).status,
      401,
    );
    const desktop = await login();
    const mobile = await login();
    assert.notEqual(desktop, mobile);
    assert.deepEqual(
      JSON.parse(
        (await http(port, '/api/session', 'GET', undefined, desktop)).text,
      ),
      { authenticated: true },
    );
    const empty = { revision: 0, progress: emptyProgress() };
    assert.deepEqual(
      JSON.parse(
        (await http(port, '/api/progress', 'GET', undefined, desktop)).text,
      ),
      empty,
    );
    const progress = {
      version: 1,
      practiced: [LESSON_IDS[0]],
      mastered: [LESSON_IDS[0]],
    };
    assert.equal(
      (
        await http(
          port,
          '/api/progress',
          'PUT',
          { revision: 0, progress },
          desktop,
          { 'Content-Type': 'text/plain' },
        )
      ).status,
      415,
    );
    assert.equal(
      (
        await http(
          port,
          '/api/progress',
          'PUT',
          { revision: 0, progress },
          desktop,
          { Origin: 'https://different.example.test' },
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await http(
          port,
          '/api/progress',
          'PUT',
          { revision: 0, progress: { version: 2 } },
          desktop,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await http(
          port,
          '/api/progress',
          'PUT',
          { revision: 0, progress, extra: 'a'.repeat(17000) },
          desktop,
        )
      ).status,
      413,
    );
    const saved = await http(
      port,
      '/api/progress',
      'PUT',
      { revision: 0, progress },
      desktop,
    );
    assert.equal(saved.status, 200);
    assert.deepEqual(JSON.parse(saved.text), { revision: 1, progress });
    assert.deepEqual(
      JSON.parse(
        (await http(port, '/api/progress', 'GET', undefined, mobile)).text,
      ),
      { revision: 1, progress },
    );
    const conflict = await http(port, '/api/progress', 'PUT', empty, mobile);
    assert.equal(conflict.status, 409);
    assert.deepEqual(JSON.parse(conflict.text), { revision: 1, progress });
    const logout = await http(port, '/api/logout', 'POST', undefined, desktop);
    assert.equal(logout.status, 200);
    assert.match(logout.headers['set-cookie']?.[0] ?? '', /Max-Age=0$/);
    assert.equal(
      (await http(port, '/api/progress', 'GET', undefined, desktop)).status,
      401,
    );
    assert.equal(
      (await http(port, '/api/progress', 'GET', undefined, mobile)).status,
      200,
    );
    const reset = await http(
      port,
      '/api/progress',
      'PUT',
      { revision: 1, progress: emptyProgress() },
      mobile,
    );
    assert.equal(reset.status, 200);
    assert.deepEqual(JSON.parse(reset.text), {
      revision: 2,
      progress: emptyProgress(),
    });
  } finally {
    await svc.close();
    await store.close();
  }
  const reopened = openSqliteProgressStore(db);
  try {
    assert.deepEqual(await reopened.load(), {
      revision: 2,
      progress: emptyProgress(),
    });
  } finally {
    await reopened.close();
    rmSync(home, { recursive: true, force: true });
  }
});
