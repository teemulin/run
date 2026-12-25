# Shared progress on Mac and iPhone

**Decision:** one responsive browser app, one small private server and SQLite for the personal-first version. The browser-only preview remains available unchanged until a separately reviewed sync implementation is ready. This is not a request to deploy a service or enable arbitrary learner-code execution.

## Structure

- `frontend/`: React/TypeScript browser application, UI, exercises and browser-local preview.
- `shared/`: ordered lesson identity registry and pure versioned progress validation; neither a browser nor database dependency. Frontend and server use the same validated contract.
- `server/`: new progress persistence and minimal private HTTP service. An asynchronous `ProgressStore` interface is independent of database technology. The SQLite implementation uses prepared statements, a versioned transactional migration and an optimistic revision number, and a separate private HTTP layer; no learner-code execution endpoint.
- `backend/` and `frontend/prototype/`: historical source. Do not start or import the historical backend to implement progress; its code-execution path remains disabled.

The SQLite adapter uses the pinned stable [better-sqlite3 package](https://github.com/WiseLibs/better-sqlite3/releases) (13.2.0) on Node 26.15.1. The [built-in Node SQLite module](https://nodejs.org/download/docs/latest-v26.x/api/sqlite.html) is still documented as a release candidate at this decision; the isolated adapter can change later. Locked installs run with lifecycle scripts disabled and native database behavior is directly tested. [Standard public GitHub Actions runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) are configured to test Linux and macOS ARM64; this does not establish actual MacBook or iPhone operation.

## Data and future PostgreSQL portability

The initial one-learner data consists of a validated version-1 progress document plus a monotonic revision in a one-row table. Preserve mastered and practiced lesson IDs and review ordering. Diagnostic answers remain session-only. No account data, source code, learner text or diagnostic history is in the snapshot. Lesson content stays in the source curriculum.

Simple SQL and a narrow async interface keep the domain independent of the database; a PostgreSQL adapter can implement the same contract with its own migrations and transactional compare-and-set. Do not claim a tested PostgreSQL migration exists until an export/import and adapter contract test have passed. PostgreSQL may be worthwhile with multiple concurrent users or other requirements; the SQLite file fits the present personal scale.

The revision check rejects stale writes instead of silently losing a more recent snapshot. An unknown schema version or malformed persisted payload is rejected without replacing the original. This is a persistence primitive, not complete sync or authentication.

## Next steps and gates

1. **Persistence foundation:** test real SQLite file reopen, sequential migration, two connections with stale revisions, input validation, and corruption/inconsistent-version preservation. Keep browser-local use intact.
2. **Authenticated same-origin sync:** create a minimal backend and serve the frontend from the same origin. Authenticate the single owner and use secure session cookies, HTTPS, strict origin/CSRF checks for writes, bounded request sizes, validation and request/error logging without sensitive content. Never expose the DB directly, never accept a client-selected database path, and never run submitted learner code. Start loopback-only; connect iPhone through the user's verified private access setup, not an unrestricted public interface. Authentication is required independently of the private network.
3. **Conflicts and existing local data:** explicitly import existing browser progress only after showing what will be imported. Never overwrite a non-empty remote or local snapshot silently. Compare-and-set conflicts must surface a clear choice or a reviewed merge rule; do not silently use last-writer-wins for mastery, review ordering or reset. A reset is explicit and revision-checked. Show saved/unsaved status; no silent lost writes. Initially require connectivity for shared progress instead of building offline sync.
4. **Operations and mobile acceptance:** place the SQLite file in an owner-only private application-data directory outside the project/workspace and served assets; restrict directory/file permissions; back up using a consistent SQLite backup or closed-database copy and test restoration. Keep database files and sidecars out of Git. The serving computer must be running and reachable when another device connects. No public deployment or paid infrastructure without separate authorization. Verify actual Mac and iPhone/Safari with the private HTTPS connection, login/logout, both devices' progress, conflict, failed connectivity, backup and restoration. Verify touch, viewport, keyboard/focus and readability; an optional browser home-screen shortcut is sufficient, no native app.

No automatic move to the AI mentor phase. The existing learner pilot still evaluates whether the app teaches useful transferable skills. The server and mobile pilot are separate implementation and acceptance gates.

## Private service (API foundation, not a deployment)

The new service uses Node's built-in HTTP and crypto APIs, with no new package dependencies. It starts only by explicit command, binds IPv4 loopback, and serves the built static frontend and a small same-origin JSON API. The frontend is still browser-local at this stage: **opening the service does not yet sync learning progress**. Learner-code execution and the historical backend are not connected.

The intended deployment is a trusted **private HTTPS** reverse proxy on the same host, configured to preserve the HTTPS host and forward `X-Forwarded-Proto: https`. The app accepts exactly the configured HTTPS host and rejects mismatched origins; API requests require the `X-Run-Request: 1` header and writes require the exact Origin. There is no CORS, authentication by forwarded identity, public bind, or HTTP login mode. The local OS account and local processes are trusted, as is the terminating proxy. This is not a network sandbox. The actual Tailscale Serve host/header behavior, private access restrictions and Safari cookies must be verified on the owner's devices before use; no Funnel or public proxy.

One owner passphrase is initialized explicitly from stdin (16–1024 UTF-8 bytes; use a long unique password). Only a salted scrypt hash is stored; use a password manager. The per-user directory `~/.run-progress` is created with mode 0700, files mode 0600, and startup rejects unsafe permissions, symlink entries and hard-linked files. Keep this directory outside the checkout and all served files; never clone or copy it into a project. No path supplied by a request is used to open a file. The SQLite database and password hash are not served. Private backups/rotation are a later operational step.

After a locked install in both packages, build the frontend and server. In a shell with history-safe hidden input, initialize the password once; for example, in **bash**:

```bash
cd frontend && npm run build
cd ../server && npm run build
read -r -s -p 'Rún owner password: ' RUN_OWNER_PASSWORD; printf '\n'
printf '%s' "$RUN_OWNER_PASSWORD" | npm run init-password
unset RUN_OWNER_PASSWORD
```

The initialization refuses to replace an existing password file. Do not copy a password or hash into shell history, source, logs, or chat. Once the proxy has been separately configured and verified, start the app with its exact private HTTPS origin (example only, replace it with the actual origin):

```bash
RUN_ORIGIN=https://run.example.test npm start
```

The default local port is 4310. Stop with Ctrl-C. Sessions are random, in-memory, bounded to eight, expire after 12 hours, and are invalidated on restart or logout. The cookie is Secure, HttpOnly, SameSite=Strict, host-only. A global five-failure cooldown and single concurrent password verification limit login work; this can temporarily lock out the sole owner, so keep the service private. Logs contain generic startup/request errors only, not request payloads, cookies or progress. Requests are bounded by body/header size, connection count and timeouts. Review the real-device trust boundary before exposing traffic.

| API | Contract |
| --- | --- |
| GET /api/session | Authentication state (no progress). |
| POST /api/login | JSON password; creates session or returns 401/429. |
| POST /api/logout | Revokes current session and clears cookie. |
| GET /api/progress | Authenticated revision and progress snapshot. |
| PUT /api/progress | Authenticated, validated revision and progress; 200 on save, 409 with current snapshot on conflict. |

The API uses the same compare-and-set contract for import and reset; the upcoming UI must make these actions explicit and confirmation-aware. No automated merge of learning data, silent import, or last-writer-wins behavior. Database backup/restore and the real Mac/iPhone pilot remain pending.
