import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 32;
const KDF = { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };
const SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE = '__Host-run-session';
const TOKEN = /^[a-f0-9]{64}$/;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, KDF, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export function validPassword(password: unknown): password is string {
  return (
    typeof password === 'string' &&
    Buffer.byteLength(password) >= 16 &&
    Buffer.byteLength(password) <= 1024
  );
}

export async function makePasswordHash(password: string): Promise<string> {
  if (!validPassword(password))
    throw new Error('Password must be 16–1024 UTF-8 bytes');
  const salt = randomBytes(16);
  return (
    'scrypt-v1:' +
    salt.toString('hex') +
    ':' +
    (await derive(password, salt)).toString('hex')
  );
}

export function parsePasswordHash(hash: string) {
  const match = /^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{64})$/.exec(hash);
  if (!match?.[1] || !match[2]) throw new Error('Invalid owner password file');
  return {
    salt: Buffer.from(match[1], 'hex'),
    key: Buffer.from(match[2], 'hex'),
  };
}

function tokenFromCookie(header: string | undefined): string | undefined {
  const matches = (header ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(COOKIE + '='));
  const token = matches[0]?.slice(COOKIE.length + 1);
  return matches.length === 1 && token && TOKEN.test(token) ? token : undefined;
}

export function sessionCookie(
  token: string,
  maxAge = SESSION_MS / 1000,
): string {
  return (
    COOKIE +
    '=' +
    token +
    '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' +
    maxAge
  );
}

export function createOwnerAuth(hash: string, now: () => number = Date.now) {
  const { salt, key } = parsePasswordHash(hash);
  const sessions = new Map<string, number>();
  let failures = 0;
  let lockedUntil = 0;
  let checking = false;

  function prune() {
    for (const [token, expiry] of sessions)
      if (expiry <= now()) sessions.delete(token);
  }

  return {
    async login(
      password: unknown,
    ): Promise<
      { kind: 'ok'; token: string } | { kind: 'invalid' | 'limited' }
    > {
      if (checking || now() < lockedUntil) return { kind: 'limited' };
      if (lockedUntil !== 0) {
        lockedUntil = 0;
        failures = 0;
      }
      if (!validPassword(password)) return { kind: 'invalid' };
      checking = true;
      try {
        const supplied = await derive(password, salt);
        if (!timingSafeEqual(supplied, key)) {
          failures++;
          if (failures >= 5) lockedUntil = now() + 60_000;
          return { kind: 'invalid' };
        }
        failures = 0;
        prune();
        if (sessions.size >= 8) {
          const oldest = sessions.keys().next().value;
          if (oldest) sessions.delete(oldest);
        }
        const token = randomBytes(32).toString('hex');
        sessions.set(token, now() + SESSION_MS);
        return { kind: 'ok', token };
      } finally {
        checking = false;
      }
    },
    authenticated(cookie: string | undefined): boolean {
      prune();
      const token = tokenFromCookie(cookie);
      return token !== undefined && sessions.has(token);
    },
    logout(cookie: string | undefined) {
      const token = tokenFromCookie(cookie);
      if (token) sessions.delete(token);
    },
  };
}
