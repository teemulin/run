import { readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makePasswordHash, parsePasswordHash } from './auth.js';
import {
  createProgressService,
  loadFrontend,
  parseOrigin,
} from './http-service.js';
import {
  acquireDataLock,
  DataBusyError,
  initializePassword,
  privateDataDirectory,
  privateDatabasePath,
  readPassword,
} from './private-data.js';
import { openSqliteProgressStore } from './sqlite-progress-store.js';
import { backupProgress, restoreProgress } from './private-backup.js';

function dataDirectory() {
  const home = realpathSync(homedir());
  const repository = realpathSync(
    fileURLToPath(new URL('../../../..', import.meta.url)),
  );
  const location = relative(repository, join(home, '.run-progress'));
  if (
    !isAbsolute(location) &&
    location !== '..' &&
    !location.startsWith('..' + sep)
  )
    throw new Error('Data directory must be outside the repository');
  return privateDataDirectory(home);
}

async function main() {
  process.umask(0o077);
  const command = process.argv[2];
  if (command === 'init-password') {
    // Read from stdin, not an argument or shell environment variable.
    const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
    const hash = await makePasswordHash(password);
    initializePassword(dataDirectory(), hash);
    console.log('Owner password initialized.');
    return;
  }
  if (command === 'backup' && process.argv.length === 3) {
    const name = await backupProgress(dataDirectory());
    console.log('Backup created: ' + name);
    return;
  }
  if (
    command === 'restore' &&
    process.argv.length === 5 &&
    process.argv[4] === '--confirm'
  ) {
    const name = process.argv[3];
    if (!name) throw new Error('Missing backup name');
    const safety = await restoreProgress(dataDirectory(), name);
    console.log(
      'Progress restored.' + (safety ? ' Pre-restore backup: ' + safety : ''),
    );
    return;
  }
  if (command !== 'serve')
    throw new Error(
      'Use init-password, serve, backup, or restore <backup-name> --confirm',
    );
  const origin = process.env.RUN_ORIGIN ?? '';
  parseOrigin(origin);
  const port = Number(process.env.RUN_PORT ?? '4310');
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw new Error('Invalid RUN_PORT');
  const assets = loadFrontend(
    fileURLToPath(new URL('../../../../frontend/dist', import.meta.url)),
  );
  const directory = dataDirectory();
  const release = acquireDataLock(directory);
  try {
    const passwordHash = readPassword(directory);
    parsePasswordHash(passwordHash);
    const store = openSqliteProgressStore(privateDatabasePath(directory));
    try {
      const service = createProgressService({
        origin,
        passwordHash,
        store,
        assets,
        onError: () => console.error('Rún request failed'),
      });
      const actual = await service.listen(port);
      console.log(
        'Rún listening on loopback port ' +
          actual +
          '; private HTTPS proxy required.',
      );
      let closing = false;
      async function stop() {
        if (closing) return;
        closing = true;
        try {
          await service.close();
        } finally {
          try {
            await store.close();
          } finally {
            release();
          }
        }
      }
      for (const event of ['SIGINT', 'SIGTERM'] as const) {
        process.once(event, () => {
          void stop().catch(() => {
            process.exitCode = 1;
          });
        });
      }
    } catch (error) {
      await store.close();
      throw error;
    }
  } catch (error) {
    release();
    throw error;
  }
}

main().catch((error: unknown) => {
  // Do not log paths, credentials, learner progress or request contents.
  console.error(
    error instanceof DataBusyError
      ? 'Rún database is in use or the lock is stale. Stop the service and consult the recovery guide.'
      : 'Rún command failed. Check the private data directory, backup arguments, password, frontend build and HTTPS origin.',
  );
  process.exitCode = 1;
});
