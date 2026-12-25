# Decision: structured and manual practice first

**Milestone 2, path B.** Accepted; the safety gate remains in force. Free-form learner-code execution remains disabled for the initial TypeScript path.

## Why

Rún is a small, personal-first learning tool for developing the ability to understand and verify TypeScript and AI-assisted code. The working frontend already supports prediction, curated review and choosing missing code, with meaningful independent checkpoints. These exercises and manual writing can teach the initial objectives without running submitted programs. A verified isolated runner is not available in this repository; adding a backend service, paid provider or a pretend sandbox would add risk and distracting complexity.

## Current boundary

- The local preview serves only the built frontend on loopback. Curated code is displayed as text; answers are choice IDs evaluated against authored data. Do not execute learner-supplied strings, import or activate the historical execution prototype, or expose an execution endpoint.
- The historical execution backend is retired from the checkout; keep the frontend prototype inactive and do not restore the retired execution path. Its former compile/audit job never established a safe execution boundary.
- The local preview keeps validated progress in the browser; the separate authenticated private progress service follows [the shared-progress decision](SHARED_PROGRESS.md). No learner code or personal/workplace source is transferred or executed, and no external services are authorized. Do not use personal or workplace source code as curriculum.
- For milestone 3, support code reading, predicting outputs, choosing or arranging curated fragments, checking AI-style proposals and selecting test cases. Any manually written solution is a practice activity that must be assessed separately; it must not be executed or awarded automatic mastery merely for being entered.

## Verification

The milestone 1 post-merge [main CI 51757278273](https://github.com/teemulin/run/actions/runs/51757278273) on `4f71f1adc2fa5392aa27ef7e6b61ad2c3a7a9756` passed both jobs: 10 unit tests, 18 Chromium tests across desktop and two mobile viewport sizes, locked installs, audits (zero known vulnerabilities at the time), lint, format, strict typecheck and build. The full three-lesson path passed, including retries, independent checks and reloaded local progress.

This PR strengthens the full-path Chromium test to allow only the local built preview assets, record and block unexpected HTTP requests and WebSocket attempts, and assert that the learner can reach all three mastered lessons and reload without unexpected requests. Hosted CI must pass on the current head; this is a regression for the tested path, not a sandbox certification, comprehensive security audit, or proof of pedagogical retention. No historical execution code is started or tested as a runner.

## Revisit only when there is a concrete need

After the initial path, assess whether automatic feedback on freely written code would demonstrably improve learning. Before enabling it, require a separate independently reviewed design and implementation with a verified trust boundary; no access to credentials, private data, host resources or other learner state; bounded resources, timeout and cancellation, safe output, and reproducible positive/negative acceptance tests in a disposable environment. If any gate is not met, execution stays off. A browser editor or a subprocess alone is not an isolation guarantee. Keep external data flow, deployment and recurring costs separate decisions.

**Follow-up:** structured/manual exercises remain the chosen approach. The decision does not authorize untrusted execution.
