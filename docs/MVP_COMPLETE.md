# Historical exercise-engine MVP notes

> **Historical prototype documentation (superseded).** These notes describe the earlier planned or partial implementation, not a current completion or safety claim. See [Vision](VISION.md), [Roadmap](ROADMAP.md) and [repository status](../README.md) for what is verified and what remains planned.

The earlier implementation notes described an exercise-engine MVP with a PostgreSQL schema, draft execution service and exercise routes, React editor and test-result UI, sample data, and backend/frontend test fixtures. These are useful reference material, not proof of a functioning application.

## Historical baseline limitations (before milestone 0)

- No complete backend server entry point or runnable backend test setup was included; full backend test coverage was not established.
- No complete frontend manifest, entry point or verified frontend runtime is included; frontend test fixtures have not been established as a runnable suite in this checkout.
- The prototype evaluates exercise source without a verified isolation boundary; syntax checks do not establish sandbox security. Do not expose or run untrusted submissions.
- The former backend CI established locked dependency installation, audit and source compilation only, not a complete learning loop.

## Next step

The active frontend is tracked in the [current README](../README.md); the historical execution backend has been removed from the checkout and remains available through Git history, not as runnable code. The new [roadmap](ROADMAP.md) defines a new personal-first TypeScript MVP, explicit CI and runtime acceptance criteria, and a safety gate before any learner-code execution. The original detailed summary remains accessible through this file's Git history, but its previous completion and security claims are superseded.
