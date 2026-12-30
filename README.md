# Rún — Learn to Code in the AI Era

Rún is a personal-first coding teacher: learn the fundamentals, practice with small enjoyable exercises, and build the ability to understand, test and verify code, including AI-assisted solutions.

The first path is TypeScript, from basic reasoning toward junior-level development skills. Rún will have its own bite-sized learning experience; it is not a clone of another learning product.

## Product direction

- [Vision and learning principles](docs/VISION.md)
- [Roadmap and acceptance criteria](docs/ROADMAP.md)
- [Structured/manual practice and execution decision](docs/EXECUTION_DECISION.md)
- [Shared browser progress and SQLite design](docs/SHARED_PROGRESS.md)

The initial MVP is one local, responsive learning path with short lessons, deterministic feedback, review, and independent skill checks. No external AI service, account system, enterprise features or public deployment is required for the first milestone.

## Current repository status (2026-12-25)

Rún has a **local learning preview** with the ten curated TypeScript lessons. The initial lesson content, review queue and optional diagnostic are implemented; real learner validation remains separate. This is not a production release.

| Area | Current status |
| --- | --- |
| Frontend | React, TypeScript, Vite and Tailwind CSS. Ten structured lessons, practice feedback, two independent checkpoint questions per lesson, a sequential path, prioritized review and an optional diagnostic. Browser-local preview or authenticated shared progress. No learner-code execution or external AI service. |
| Progress persistence | Separate `server/` SQLite adapter, private authenticated same-origin API, and browser sync with explicit import/conflict handling. Owner-only SQLite backup/restore commands; [real-device acceptance](docs/DEVICE_PILOT.md) is still pending. |
| Historical source | Earlier partial frontend files are preserved under `frontend/prototype/`. The incomplete execution backend has been retired from the checkout; its source remains in Git history. |
| CI | [Dependency checks](https://github.com/teemulin/run/actions/workflows/dependency-checks.yml) runs locked installs, audits, frontend lint/format/typecheck/unit/build plus both browser suites, and real SQLite/private HTTP service tests on Linux and macOS. |
| Safety | No execution endpoint is provided; do not activate the retired prototype or run untrusted submissions. Structured and manual practice first; a separately reviewed and verified isolation gate is mandatory for any future free-form execution. |

## Run the local frontend

Use the Node version in [.nvmrc](.nvmrc). From the repository root:

```bash
cd frontend &&
  npm ci --strict-peer-deps --ignore-scripts --no-audit --fund=false &&
  npm run dev
```

Open the local address printed by Vite (by default `http://127.0.0.1:5173`). Stop with Ctrl-C in that terminal. The development server binds to loopback; do not expose it on a public interface. No database or backend service is required for the learning preview.

## Quality checks

From `frontend/`:

```bash
npm audit --omit=dev --audit-level=low &&
  npm audit --audit-level=high &&
  npm run qa
```

For browser tests, explicitly install the Playwright-pinned Chromium in a suitable test environment, then test the built preview:

```bash
./node_modules/.bin/playwright install chromium &&
  npm run test:e2e
```

In the local Vite preview, progress is stored under a versioned key in this browser, not in an account or database. Use one active tab; clearing site data or resetting progress removes your saved learning history. Practice is tracked separately from passing both checkpoint questions; this is not a formal certification of mastery. Checkpoint, review and diagnostic choices are hidden until you ask to reveal them; work out your answer first. Practice hints are optional; selected lessons include ungraded no-choice self-checks with worked examples. Review prioritizes missed questions, passed-but-unreviewed skills and then oldest correct reviews; diagnostic results guide practice without changing progress. The saved version-1 field `mastered` keeps its historic name for compatibility and represents passed checkpoints only. See [learner pilot](docs/LEARNER_PILOT.md).

The local browser suite uses a locally built preview and desktop/mobile Chromium viewports; the separate shared suite exercises the built service through a disposable loopback HTTPS fixture. It does not establish real-device Safari or production behavior. See [validation evidence](docs/VALIDATION.md).

The new progress service and repository can be tested independently with disposable loopback HTTP and SQLite tests (no external service or learner-code execution):

```bash
cd server &&
  npm ci --strict-peer-deps --ignore-scripts --no-audit --fund=false &&
  npm test
```

See [private service setup and limitations](docs/SHARED_PROGRESS.md#private-service-api-foundation-not-a-deployment) and [backup and recovery](docs/SHARED_PROGRESS.md#backup-and-recovery). Do not use an unverified reverse proxy. For the shared browser suite, build both the frontend and server, install the pinned Chromium, then run `npm run test:shared` from `frontend/`.

## Development

- Start from the next milestone in the roadmap. Keep changes focused, with separate logical commits, a topic branch, reviewed PRs and green CI before merging. Never commit directly to main.
- Prefer the smallest useful implementation; use stable compatible tools and locked dependencies.
- Keep private work, credentials, personal learner data and private development-tool contents out of this public repository.
- No external deployment or real submitted-code processing before the relevant review and safety gates.

## Historical implementation notes

- [Architecture prototype](docs/architecture.md)
- [Exercise engine prototype](docs/EXERCISE_ENGINE.md)
- [Earlier MVP implementation summary](docs/MVP_COMPLETE.md)

Made with care by Teemu Lindberg.

## License

Rún's original application code, learning materials and documentation are available under the [MIT License](LICENSE). Third-party works and dependencies remain subject to their own licenses and notices.
