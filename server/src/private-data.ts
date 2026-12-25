import {
  constants,
  lstatSync,
  mkdirSync,
  openSync,
  fstatSync,
  readFileSync,
  closeSync,
  writeFileSync,
  realpathSync,
  rmdirSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function assertPrivate(path: string, directory: boolean) {
  const stat = lstatSync(path);
  if (
    (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1) ||
    (stat.mode & 0o077) !== 0 ||
    stat.uid !== process.getuid?.()
  ) {
    throw new Error(
      'Rún data must be owner-only, regular files in a private directory',
    );
  }
}

// Never use a request-supplied path. The data directory is fixed beneath the
// trusted account's home directory; startup rejects symlinks and unsafe modes.
export function privateDataDirectory(home = homedir()): string {
  const directory = join(realpathSync(home), '.run-progress');
  try {
    mkdirSync(directory, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  assertPrivate(directory, true);
  return directory;
}

export function passwordPath(directory: string): string {
  return join(directory, 'owner-password');
}

export function initializePassword(directory: string, hash: string): void {
  assertPrivate(directory, true);
  writeFileSync(passwordPath(directory), hash + '\n', {
    flag: 'wx',
    mode: 0o600,
  });
}

export function readPassword(directory: string): string {
  assertPrivate(directory, true);
  const filename = passwordPath(directory);
  assertPrivate(filename, false);
  const fd = openSync(filename, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    if (
      !stat.isFile() ||
      stat.nlink !== 1 ||
      stat.uid !== process.getuid?.() ||
      (stat.mode & 0o077) !== 0 ||
      stat.size > 128
    )
      throw new Error('Invalid owner password file');
    return readFileSync(fd, 'utf8').trim();
  } finally {
    closeSync(fd);
  }
}

export function privateDatabasePath(directory: string, create = true): string {
  assertPrivate(directory, true);
  const path = join(directory, 'progress.sqlite');
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    try {
      assertPrivate(path + suffix, false);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  if (!create) {
    assertPrivate(path, false);
    return path;
  }
  // Existing database is never truncated. SQLite later opens the private path.
  const fd = openSync(
    path,
    constants.O_CREAT | constants.O_RDWR | constants.O_NOFOLLOW,
    0o600,
  );
  closeSync(fd);
  return path;
}

// All CLI operations that touch the progress database take this exclusive lock.
// A crash intentionally leaves the lock behind; only the owner may remove an
// empty stale lock after confirming that no Rún process is running.
export class DataBusyError extends Error {}

export function acquireDataLock(directory: string): () => void {
  assertPrivate(directory, true);
  const lock = join(directory, 'database.lock');
  try {
    mkdirSync(lock, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      throw new DataBusyError('Rún database is in use or the lock is stale');
    throw error;
  }
  let held = true;
  return () => {
    if (!held) return;
    rmdirSync(lock);
    held = false;
  };
}
