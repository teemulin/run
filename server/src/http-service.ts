import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { validateProgress } from '../../shared/progress-model.js';
import { createOwnerAuth, sessionCookie } from './auth.js';
import type { ProgressStore } from './progress-store.js';

const MAX_BODY = 16 * 1024;
const API_HEADER = 'x-run-request';
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";

type Asset = { body: Buffer; type: string };
export function loadFrontend(directory: string): ReadonlyMap<string, Asset> {
  const assets = new Map<string, Asset>();
  function add(url: string, file: string, type: string) {
    if (!lstatSync(file).isFile()) throw new Error('Invalid frontend asset');
    assets.set(url, { body: readFileSync(file), type });
  }
  if (
    !lstatSync(directory).isDirectory() ||
    !lstatSync(join(directory, 'assets')).isDirectory()
  )
    throw new Error('Build the frontend first');
  add('/', join(directory, 'index.html'), 'text/html; charset=utf-8');
  const index = assets.get('/');
  if (!index) throw new Error('Missing built frontend document');
  const html = index.body.toString('utf8');
  if (!html.includes('</head>')) throw new Error('Missing frontend head');
  assets.set('/', {
    ...index,
    body: Buffer.from(
      html.replace(
        '</head>',
        '<meta name="run-progress-mode" content="shared"></head>',
      ),
    ),
  });
  for (const name of readdirSync(join(directory, 'assets'))) {
    if (!/^[a-zA-Z0-9_-]+\.(js|css)$/.test(name)) continue;
    add(
      '/assets/' + name,
      join(directory, 'assets', name),
      name.endsWith('.js')
        ? 'text/javascript; charset=utf-8'
        : 'text/css; charset=utf-8',
    );
  }
  return assets;
}

export function parseOrigin(value: string): URL {
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.origin !== value ||
    url.username ||
    url.password
  )
    throw new Error(
      'RUN_ORIGIN must be the exact private HTTPS origin, without a trailing slash',
    );
  return url;
}

function json(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(data));
}

function headers(response: ServerResponse) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Security-Policy', CSP);
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Strict-Transport-Security', 'max-age=31536000');
}

class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function body(request: IncomingMessage): Promise<unknown> {
  if (
    !/^application\/json(?:;\s*charset=utf-8)?$/i.test(
      request.headers['content-type'] ?? '',
    )
  )
    throw new RequestError(415, 'JSON required');
  const length = request.headers['content-length'];
  if (length !== undefined && Number(length) > MAX_BODY)
    throw new RequestError(413, 'Request too large');
  const chunks: Buffer[] = [];
  let size = 0;
  // Limit streamed requests too; the connection is closed after a rejected body.
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    size += bytes.length;
    if (size > MAX_BODY) throw new RequestError(413, 'Request too large');
    chunks.push(bytes);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new RequestError(400, 'Invalid JSON');
  }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new RequestError(400, 'Invalid request');
  return value as Record<string, unknown>;
}

export function createProgressService(options: {
  origin: string;
  passwordHash: string;
  store: ProgressStore;
  assets: ReadonlyMap<string, Asset>;
  onError?: () => void;
  now?: () => number;
}) {
  const origin = parseOrigin(options.origin);
  const auth = createOwnerAuth(options.passwordHash, options.now);
  async function handle(request: IncomingMessage, response: ServerResponse) {
    headers(response);
    // Only the configured HTTPS host and a local HTTPS reverse proxy are supported.
    // Forwarded host/identity headers do not provide authorization.
    if (
      request.socket.remoteAddress !== '127.0.0.1' ||
      request.headers.host !== origin.host ||
      request.headers['x-forwarded-proto'] !== 'https'
    )
      return json(response, 403, {
        error: 'Private HTTPS connection required',
      });
    if (
      request.headers.origin !== undefined &&
      request.headers.origin !== origin.origin
    )
      return json(response, 403, { error: 'Origin not allowed' });
    const path = request.url ?? '';
    const method = request.method ?? '';
    const asset = options.assets.get(path);
    if (asset && (method === 'GET' || method === 'HEAD')) {
      response.writeHead(200, {
        'Content-Type': asset.type,
        'Content-Length': asset.body.length,
      });
      response.end(method === 'HEAD' ? undefined : asset.body);
      return;
    }
    const route =
      path === '/api/session' ||
      path === '/api/login' ||
      path === '/api/logout' ||
      path === '/api/progress';
    if (!route) return json(response, 404, { error: 'Not found' });
    // Browser requests use a same-origin-only header, and writes additionally
    // require the exact Origin. No CORS or preflight permission is granted.
    if (
      request.headers[API_HEADER] !== '1' ||
      (method !== 'GET' && request.headers.origin !== origin.origin)
    )
      return json(response, 403, { error: 'Same-origin request required' });
    const cookie = request.headers.cookie;
    if (path === '/api/session' && method === 'GET')
      return json(response, 200, { authenticated: auth.authenticated(cookie) });
    if (path === '/api/login' && method === 'POST') {
      const input = object(await body(request));
      const result = await auth.login(input.password);
      if (result.kind === 'limited') {
        response.setHeader('Retry-After', '60');
        return json(response, 429, { error: 'Try again later' });
      }
      if (result.kind !== 'ok')
        return json(response, 401, { error: 'Invalid password' });
      auth.logout(cookie);
      response.setHeader('Set-Cookie', sessionCookie(result.token));
      return json(response, 200, { authenticated: true });
    }
    if (!auth.authenticated(cookie))
      return json(response, 401, { error: 'Login required' });
    if (path === '/api/logout' && method === 'POST') {
      auth.logout(cookie);
      response.setHeader('Set-Cookie', sessionCookie('', 0));
      return json(response, 200, { authenticated: false });
    }
    if (path === '/api/progress' && method === 'GET')
      return json(response, 200, await options.store.load());
    if (path === '/api/progress' && method === 'PUT') {
      const input = object(await body(request));
      const revision = input.revision;
      const progress = validateProgress(input.progress);
      if (
        typeof revision !== 'number' ||
        !Number.isSafeInteger(revision) ||
        revision < 0 ||
        !progress
      )
        return json(response, 400, { error: 'Invalid progress snapshot' });
      // Recheck authentication after reading a potentially slow request body.
      if (!auth.authenticated(cookie))
        return json(response, 401, { error: 'Login required' });
      const result = await options.store.compareAndSet(revision, progress);
      return json(
        response,
        result.kind === 'saved' ? 200 : 409,
        result.snapshot,
      );
    }
    return json(response, 405, { error: 'Method not allowed' });
  }

  const server = createServer(
    {
      requestTimeout: 15_000,
      headersTimeout: 10_000,
      maxHeaderSize: 8192,
      keepAliveTimeout: 5000,
      connectionsCheckingInterval: 1000,
    },
    (request, response) => {
      void handle(request, response).catch((error: unknown) => {
        if (response.destroyed) return;
        if (error instanceof RequestError) {
          response.setHeader('Connection', 'close');
          json(response, error.status, { error: error.message });
        } else {
          options.onError?.();
          if (!response.headersSent)
            json(response, 500, { error: 'Service unavailable' });
          else response.destroy();
        }
      });
    },
  );
  server.maxConnections = 32;
  server.timeout = 15_000;
  server.maxRequestsPerSocket = 100;
  // The caller can only start the service through this loopback binding.
  return {
    async listen(port: number) {
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', () => {
          server.off('error', reject);
          resolve();
        });
      });
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('Unexpected listen address');
      return address.port;
    },
    async close() {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    },
  };
}
