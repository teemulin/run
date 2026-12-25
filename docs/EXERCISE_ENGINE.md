# Historical exercise-engine prototype

> **Historical prototype documentation (superseded).** These notes describe the earlier planned or partial implementation, not a current completion or safety claim. See [Vision](VISION.md), [Roadmap](ROADMAP.md) and [repository status](../README.md) for what is verified and what remains planned.

## Earlier design

The original design aimed to present short exercises with starter code, test cases, feedback, and result history. It included draft exercise routes, a prototype execution service, a PostgreSQL schema, sample data, partial React components and test fixtures.

## Historical baseline (before milestone 0)

- Backend exercise-related source can compile with the committed dependency manifest and lock. There is no complete backend application entry point or runnable backend test configuration in this checkout.
- Frontend editor, exercise page, results and test fixtures remain partial; there is no complete frontend package or verified application build.
- The earlier source includes prototype code evaluation and syntax checks, not a verified security isolation boundary. Do not execute untrusted submissions or expose the execution endpoint. No complete or safe sandbox is claimed.
- Test fixtures are not a verified test suite, and source compilation is not runtime or integration testing.

## Future direction

The active frontend is described in the [current README](../README.md). Build the structured/manual learning experience independently of a free-form runner. The roadmap defines the separate safety decision for enabling execution, if and when boundaries can be independently verified. Learner progress must reflect actual understanding, not just getting a test to pass.

The full earlier implementation guide is retained in this file's Git history; its API examples and deployment steps are not current instructions.
