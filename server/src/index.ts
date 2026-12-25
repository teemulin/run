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
  initializePassword,
  privateDataDirectory,
  privateDatabasePath,
  readPassword,
} from './private-data.js';
import { openSqliteProgressStore } from './sqlite-progress-store.js';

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
  if (command !== 'serve') throw new Error('Use init-password or serve');
  const origin = process.env.RUN_ORIGIN ?? '';
  parseOrigin(origin);
  const port = Number(process.env.RUN_PORT ?? '4310');
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw new Error('Invalid RUN_PORT');
  const assets = loadFrontend(
    fileURLToPath(new URL('../../../../frontend/dist', import.meta.url)),
  );
  const directory = dataDirectory();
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
        await store.close();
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
}

main().catch(() => {
  // Do not log paths, credentials, learner progress or request contents.
  console.error(
    'Rún startup failed. Check the private data directory, password, frontend build and HTTPS origin.',
  );
  process.exitCode = 1;
});
