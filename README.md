# Rún — Learn to Code in the AI Era

Rún is a personal-first coding teacher: learn the fundamentals, practice with small enjoyable exercises, and build the ability to understand, test and verify code, including AI-assisted solutions.

The first path is TypeScript, from basic reasoning toward junior-level development skills. Rún will have its own bite-sized learning experience; it is not a clone of another learning product.

## Product direction

- [Vision and learning principles](docs/VISION.md)
- [Roadmap and acceptance criteria](docs/ROADMAP.md)

The initial MVP is one local, responsive learning path with short lessons, deterministic feedback, review, and independent skill checks. No external AI service, account system, enterprise features or public deployment is required for the first milestone.

## Current repository status (2026-12-25)

Rún has a **local frontend foundation** with one curated TypeScript lesson preview. This is not the completed learning path or a production release.

| Area | Current status |
| --- | --- |
| Frontend | React, TypeScript, Vite and Tailwind CSS. One accessible multiple-choice code-reading exercise, deterministic answer feedback and retry in the browser. No learner-code execution, persisted progress, authentication or external AI service. |
| Historical source | Earlier partial frontend files are preserved under `frontend/prototype/`; the existing backend remains a partial prototype and is not started or contacted by the active app. |
| CI | [Dependency checks](https://github.com/teemulin/run/actions/workflows/dependency-checks.yml) retains the backend dependency/compile job and adds a frontend locked-install/audit, lint, formatting, typecheck, unit-test, build and browser-preview job. |
| Safety | Do not expose the historical execution endpoint or run untrusted submissions. A reviewed isolation decision and acceptance tests are prerequisites for any free-form execution. |

## Run the local frontend

Use the Node version in [.nvmrc](.nvmrc). From the repository root:

```bash
cd frontend &&
  npm ci --strict-peer-deps --ignore-scripts --no-audit --fund=false &&
  npm run dev
```

Open the local address printed by Vite (by default `http://127.0.0.1:5173`). Stop with Ctrl-C in that terminal. The development server binds to loopback; do not expose it on a public interface. No database or backend service is required for the lesson preview.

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

The browser suite uses a locally built preview and desktop/mobile Chromium viewports. It does not establish real-device Safari or production behavior. See [validation evidence](docs/VALIDATION.md).

The historical backend dependency/source-compilation check remains separate. It does not start the server or execute requests:

```bash
cd backend &&
  npm ci --ignore-scripts --no-audit --fund=false &&
  npm audit --omit=dev --audit-level=low &&
  npm audit --audit-level=high &&
  npm run build
```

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
