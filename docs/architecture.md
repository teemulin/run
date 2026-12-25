# Historical architecture overview

> **Historical prototype documentation (superseded).** These notes describe the earlier planned or partial implementation, not a current completion or safety claim. See [Vision](VISION.md), [Roadmap](ROADMAP.md) and [repository status](../README.md) for what is verified and what remains planned.

The earlier design proposed a React/TypeScript frontend, Express/Node.js backend, and PostgreSQL database for courses, exercises and user progress. It was an intended client/server architecture, not a fully implemented or verified system.

At the historical baseline, the source included a backend dependency manifest, database schema, exercise routes and a prototype execution service, plus partial frontend components. Authentication, complete app startup, end-to-end testing and safe execution were not established at that baseline. See the [current README](../README.md) for active frontend status.

## Current architectural direction

Start with the smallest local-first responsive learning app, with deterministic content and progress separate from the UI. The retired execution backend remains in Git history for reference; do not restore its execution route. The current [private progress service](SHARED_PROGRESS.md) solves a distinct, reviewed need. Any execution of learner code requires its own independently verified safety boundary and acceptance gate; structured/manual exercises remain available without one.

Follow [ROADMAP.md](ROADMAP.md) for the next implementation milestone. The detailed original architecture is retained in this file's Git history for reference, not as current setup or security instructions.
