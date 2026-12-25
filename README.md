# Rún — Learn to Code in the AI Era

Rún is a personal-first coding teacher: learn the fundamentals, practice with small enjoyable exercises, and build the ability to understand, test and verify code, including AI-assisted solutions.

The first path is TypeScript, from basic reasoning toward junior-level development skills. Rún will have its own bite-sized learning experience; it is not a clone of another learning product.

## Product direction

- [Vision and learning principles](docs/VISION.md)
- [Roadmap and acceptance criteria](docs/ROADMAP.md)

The initial MVP is one local, responsive learning path with short lessons, deterministic feedback, review, and independent skill checks. No external AI service, account system, enterprise features or public deployment is required for the first milestone.

## Current repository status (2026-12-25)

This repository is a **partial prototype**, not a runnable application release.

| Area | Current status |
| --- | --- |
| Backend | Exercise route, execution-service and database source, dependency manifest and lockfile. No backend server entry point or runnable backend test configuration in this checkout. |
| Frontend | Partial React component/page source and test fixtures. No complete frontend manifest, application entry point or verified build. |
| CI | [Dependency checks](https://github.com/teemulin/run/actions/workflows/dependency-checks.yml) install the locked backend dependencies, audit dependencies and compile tracked backend source; this is not a runtime or full application test. |
| Exercise execution | Prototype only. Do not run untrusted submissions or expose an execution endpoint. A reviewed isolation design and acceptance tests are required before enabling free-form code. |

Historical exercise-engine documents describe the earlier intended prototype and should not be read as claims that the current checkout is complete, secure or deployable.

## Verified baseline checks

Use the version in [.nvmrc](.nvmrc) and run the existing dependency and source-compilation workflow locally:

```bash
cd backend &&
  npm ci --ignore-scripts --no-audit --fund=false &&
  npm audit --omit=dev --audit-level=low &&
  npm audit --audit-level=high &&
  npm run build
```

These checks do not start a server, run submitted code or prove an application works. See the [exact main CI baseline](https://github.com/teemulin/run/actions/runs/51609570323). Frontend dependencies, actual app startup, test coverage and safe exercise execution remain planned work.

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
