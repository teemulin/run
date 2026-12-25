import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer as createHttpsServer } from 'node:https';
import { request } from 'node:http';
import { createServer as createTcpServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = fileURLToPath(new URL('../../../server', import.meta.url));
export const PASSWORD = 'synthetic-browser-only-passphrase';

// A disposable loopback-only TLS terminator for browser tests, not a deployment
// configuration. It supplies the exact Host and HTTPS forwarding header.
export async function launchSharedFixture() {
  const home = mkdtempSync(join(tmpdir(), 'run-shared-browser-'));
  const cert = join(home, 'cert.pem');
  const key = join(home, 'key.pem');
  const reserved = createTcpServer();
  await new Promise<void>((resolve) =>
    reserved.listen(0, '127.0.0.1', resolve),
  );
  const address = reserved.address();
  if (!address || typeof address === 'string')
    throw new Error('Invalid test address');
  const servicePort = address.port;
  await new Promise<void>((resolve, reject) =>
    reserved.close((error) => (error ? reject(error) : resolve())),
  );
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-keyout',
      key,
      '-out',
      cert,
    ],
    { stdio: 'ignore' },
  );

  const proxy = createHttpsServer(
    { key: readFileSync(key), cert: readFileSync(cert) },
    (incoming, response) => {
      const upstream = request(
        {
          hostname: '127.0.0.1',
          port: servicePort,
          path: incoming.url,
          method: incoming.method,
          headers: { ...incoming.headers, 'x-forwarded-proto': 'https' },
        },
        (result) => {
          response.writeHead(result.statusCode ?? 502, result.headers);
          result.pipe(response);
        },
      );
      upstream.on('error', () => {
        if (!response.headersSent) response.writeHead(502);
        response.end();
      });
      incoming.pipe(upstream);
    },
  );
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  const proxyAddress = proxy.address();
  if (!proxyAddress || typeof proxyAddress === 'string')
    throw new Error('Invalid proxy address');
  const origin = 'https://127.0.0.1:' + proxyAddress.port;
  const env = {
    ...process.env,
    HOME: home,
    RUN_ORIGIN: origin,
    RUN_PORT: String(servicePort),
  };
  const args = ['dist/server/src/index.js'];
  let child: ReturnType<typeof spawn> | undefined;
  async function stopService() {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exit = once(child, 'exit');
      child.kill('SIGTERM');
      const timer = setTimeout(() => child?.kill('SIGKILL'), 5000);
      try {
        await exit;
      } finally {
        clearTimeout(timer);
      }
    }
    if (child?.exitCode !== 0) throw new Error('Service did not stop cleanly');
  }
  async function close() {
    proxy.closeAllConnections();
    await new Promise<void>((resolve) => proxy.close(() => resolve()));
    try {
      if (child) await stopService();
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  }
  async function startService() {
    if (child && child.exitCode === null && child.signalCode === null)
      throw new Error('Service already running');
    child = spawn(process.execPath, [...args, 'serve'], {
      cwd: serverRoot,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const running = child;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Service startup timed out')),
        10_000,
      );
      running.stdout?.on('data', (chunk: Buffer) => {
        if (chunk.toString().includes('Rún listening on loopback')) {
          clearTimeout(timeout);
          resolve();
        }
      });
      running.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
      running.once('exit', () => {
        clearTimeout(timeout);
        reject(new Error('Service exited before startup'));
      });
    });
  }
  function maintenance(...command: string[]) {
    return spawnSync(process.execPath, [...args, ...command], {
      cwd: serverRoot,
      env,
      encoding: 'utf8',
      timeout: 20_000,
    });
  }
  try {
    execFileSync(process.execPath, [...args, 'init-password'], {
      cwd: serverRoot,
      env,
      input: PASSWORD,
      stdio: ['pipe', 'ignore', 'pipe'],
      timeout: 20_000,
    });
    await startService();
    return {
      origin,
      close,
      ca: readFileSync(cert),
      startService,
      stopService,
      maintenance,
    };
  } catch (error) {
    try {
      await close();
    } catch {
      // Preserve the original startup failure rather than a secondary exit error.
    }
    throw error;
  }
}
