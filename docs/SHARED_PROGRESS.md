# Shared progress on Mac and iPhone

**Decision:** one responsive browser app, one small private server and SQLite for the personal-first version. The browser-only preview remains available without a backend, alongside the authenticated shared-progress mode. This is not a request to deploy a service or enable arbitrary learner-code execution.

## Structure

- `frontend/`: React/TypeScript browser application, UI, exercises and browser-local preview.
- `shared/`: ordered lesson identity registry and pure versioned progress validation; neither a browser nor database dependency. Frontend and server use the same validated contract.
- `server/`: new progress persistence and minimal private HTTP service. An asynchronous `ProgressStore` interface is independent of database technology. The SQLite implementation uses prepared statements, a versioned transactional migration and an optimistic revision number, and a separate private HTTP layer; no learner-code execution endpoint.
- `frontend/prototype/`: historical frontend source. The retired `backend/` is available only in Git history, not part of the checkout or runtime. Do not restore or use its execution path.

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

The new service uses Node's built-in HTTP and crypto APIs, with no new package dependencies. It starts only by explicit command, binds IPv4 loopback, and serves the built static frontend and a small same-origin JSON API. The server inserts a fixed shared-mode marker into the served index; Vite’s ordinary preview has no marker and remains browser-local with no network service requests. The shared UI requires sign-in before displaying learning progress. Learner-code execution is disabled; the historical execution backend has been retired.

The intended deployment is a trusted **private HTTPS** reverse proxy on the same host, configured to preserve the HTTPS host and forward `X-Forwarded-Proto: https`. The app accepts exactly the configured HTTPS host and rejects mismatched origins; API requests require the `X-Run-Request: 1` header and writes require the exact Origin. There is no CORS, authentication by forwarded identity, public bind, or HTTP login mode. The local OS account and local processes are trusted, as is the terminating proxy. This is not a network sandbox. The actual Tailscale Serve host/header behavior, private access restrictions and Safari cookies must be verified on the owner's devices before use; no Funnel or public proxy.

One owner passphrase is initialized explicitly from stdin (16–1024 UTF-8 bytes; use a long unique password). Only a salted scrypt hash is stored; use a password manager. The per-user directory `~/.run-progress` is created with mode 0700, files mode 0600, and startup rejects unsafe permissions, symlink entries and hard-linked files. Keep this directory outside the checkout and all served files; never clone or copy it into a project. No path supplied by a request is used to open a file. The SQLite database and password hash are not served. Private backup and recovery commands are available below; automatic scheduling and off-device backup are not configured.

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

The API uses the same compare-and-set contract for import and reset; the UI previews imports and asks for explicit confirmation before replacing shared progress. No automated merge of learning data, silent import, or last-writer-wins behavior. Database backup/restore is an owner-only CLI operation; the real Mac/iPhone pilot remains pending.

## Browser sync and local preview

- The private origin uses the single-owner session, never saves the password in browser storage, reads the authoritative server snapshot after sign-in/reload, and automatically refreshes when a page becomes visible again if no save is pending. A manual Refresh progress button covers simultaneous open screens. The service remains the only authoritative shared progress store.
- One revision-checked save is in flight at a time. Learning controls are paused while saving or resolving an unsuccessful save. A successful response is validation-checked before the app reports saved progress. A conflict shows both server and pending progress totals and requires a deliberate discard or confirmed replacement, using the latest reported revision. No silent merge or overwrite.
- A failed save retains the intended snapshot and original revision in memory and, where available, this tab's sessionStorage for reload recovery. No draft is resent automatically on startup. If storage is unavailable, the UI warns to keep the tab open; the browser's unload warning is best-effort, and closing a tab may lose an unsaved change. This is not offline learning or a background synchronization engine. A failed refresh pauses new learning until the private connection returns.
- Local preview can **Export progress** as a JSON file (learner data: keep it private, not in Git). Import explicitly previews the selected progress and server progress, then confirms replacing it using CAS. If the private origin already has old browser-local progress, it can also be selected. Different origins cannot read each other's localStorage, so export and import is the supported transfer. No local progress is erased automatically.
- Shared reset always confirms and uses the current revision; a stale zero-progress browser cannot silently reset a newer server snapshot. Logout revokes the session and removes shared learning content from the screen; resolve or explicitly discard any pending change first.

CI exercises built frontend login, saving, two separate browser contexts, actual SQLite conflict, explicit discard, reset, interrupted save and recovery, validated import, secure cookie attributes, return-to-tab refresh and pending-draft protection, and logout through a disposable loopback TLS proxy. Chromium checks cover a 1280 px desktop and touch/mobile-emulated 390 and 320 px viewports. These are emulations, not Safari or native devices. Only the test contexts accept their ephemeral self-signed certificate and restrict requests to the fixture origin. Production requires the trusted private HTTPS setup; transiting a real Tailscale network and iPhone Safari behavior still need the device pilot.

## Backup and recovery

Run maintenance from `server/` after a locked install and `npm run build`. First resolve any pending browser changes, sign out, and stop the private service (Ctrl-C in its serving terminal). Do not run these commands against a real learner's data as part of testing. The server and maintenance CLI take the same exclusive directory lock; they cannot run concurrently.

```bash
npm run backup
# Prints: Backup created: progress-<timestamp>-<unique-id>.sqlite
```

This uses SQLite's consistent backup API, verifies the schema, integrity, exact revision and validated progress of the copy, and saves an owner-only standalone file under `~/.run-progress/backups/`. Each backup has a distinct generated name and is never overwritten. Only the progress database is backed up; the owner password hash is not included. Keep backups private and outside the repository. This is a local backup, not automatic rotation, encryption, or off-device disaster protection; retain a separate protected copy if needed.

To restore, select the exact existing filename (not an absolute path), understand that it will replace shared progress, and explicitly confirm:

```bash
npm run restore -- progress-<timestamp>-<unique-id>.sqlite --confirm
```

The command checks the backup's integrity, schema, payload and owner-only permissions; rejects path traversal, symlinks, hard links and SQLite sidecars; and first creates a verified pre-restore safety backup of any valid current database. The selected progress is applied transactionally as a **new** revision greater than both current and backed-up revisions. The password hash and browser-local history are unchanged. The service remains stopped until you restart it explicitly; the restart invalidates old authenticated sessions. Sign in again and check your path; never resend an old pending browser draft blindly. To undo a mistaken restore, restore the printed pre-restore backup by the same procedure.

If the live database is missing, a valid backup can restore into a new database. If the live database is corrupt, the command refuses to overwrite it. With the service stopped and all browser sessions closed, preserve the original database and any associated `-journal`, `-wal` or `-shm` files together in a separate owner-only recovery directory before attempting a restore into a missing database. Do not delete the originals. If progress was lost, discard any pre-recovery pending browser drafts before resuming; their old revision numbers may be unrelated to the recovered database. If a failed shutdown leaves the empty `~/.run-progress/database.lock` directory, verify no Rún service or maintenance process is still running before manually removing that empty directory with `rmdir`; never remove a live lock or recursively delete private data. The local OS account remains trusted; this is not protection against arbitrary concurrent same-owner processes.

The storage suite tests real databases, pre-restore copies, revision monotonicity and rejection of unsafe/corrupt files. The shared browser suite additionally exercises the actual CLI, refusal during service runtime, real service stop/start, and learning progress after recovery. Actual Mac/iPhone private-network acceptance and backup retention policy remain separate.

Use the [Mac/iPhone device pilot checklist](DEVICE_PILOT.md) before treating the private shared mode as accepted for personal use.
