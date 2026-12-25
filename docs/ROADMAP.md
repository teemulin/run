# Rún — roadmap

**Status:** milestones 0–2 are merged and verified; [structured/manual practice first](EXECUTION_DECISION.md) is accepted. Milestone 3A is merged; 3B implements review and diagnostic. A [real learner pilot](LEARNER_PILOT.md) is required before milestone 3 can be considered validated. See [VISION.md](VISION.md), [repository status](../README.md) and [validation](VALIDATION.md).

The priority is a small, reliable learning experience for one individual. The product should be easy to start, enjoyable to return to, and useful for learning to understand, write, debug and verify TypeScript in AI-assisted development.

## MVP: one complete learning path

- A responsive path screen with 10 short TypeScript lessons.
- Brief explanations, varied exercises, feedback, retries and independent mastery checks.
- A review queue and progress saved locally for a single learner. Initial development is local-only; no user account, synchronized cloud data or shared grading required.
- Code-reading and curated AI-style review examples from the beginning. Add free-form execution only after its dedicated safety gate has passed.
- A repeatable local development workflow and green CI, without requiring a paid AI or hosting service.

### Initial lesson sequence

| Lesson | Skill | Evidence of understanding |
| --- | --- | --- |
| 1 | Values, variables and expressions | Predict a value and change a calculation |
| 2 | Conditions and boolean logic | Choose a branch and correct a boundary case |
| 3 | Functions and parameters | Explain a return value and complete a small function |
| 4 | Arrays and iteration | Trace a transformation and correct an off-by-one mistake |
| 5 | Object shapes and interfaces | Describe a data model and make a valid object |
| 6 | Type annotations and inference | Identify the inferred type and fix a mismatch |
| 7 | Unions and narrowing | Handle each variant and justify a guard |
| 8 | Optional values and error handling | Distinguish missing values and correct error-prone code |
| 9 | First generic function | Explain how a type parameter preserves the return type |
| 10 | Review and test an AI-style proposal | Decide whether it satisfies the requirement; verify boundary cases, explain and fix any defect |

These are initial objectives, not a curriculum exhaustively covering TypeScript. Later modules: async/await and APIs, practical debugging, test design, small applications, and progressively more realistic junior-level tasks. Introduce lightweight reasoning and verification from lesson 1, not only in the final challenge.

## Delivery sequence

Each milestone starts on a focused branch, has explicit acceptance criteria, and is merged through a reviewed PR. Start the next dependent milestone after the previous main CI is verified green. A failing check or valid review finding is corrected and reviewed again. Do not deploy or enable execution solely because source compilation passed.

### 0 — Honest, reproducible application foundation

- Reconcile the current partial source and obsolete setup instructions. Establish the smallest runnable React/TypeScript local app and document exact commands; retain the old execution backend temporarily as historical reference until its responsibilities are deliberately decided. It has since been retired from the active checkout.
- Use the existing repository's supported stable, compatible toolchain; lock dependencies and verify lint, format, typecheck, unit tests and build. Add frontend Dependabot coverage when a real manifest and lock exist.
- Keep shared engineering conventions consistent with the existing project workflow. Do not duplicate private tooling content in this public repository.
- No unrestricted user-supplied code execution, real identities, production data or public hosting in this milestone.

**Done when:** a fresh disposable checkout can install locked dependencies and start a local preview with one working lesson route. The frontend has a required CI job for locked install, lint, formatting, typecheck, unit tests, build and browser checks; the current private service is tested on Linux and macOS. Test actual frontend startup and lesson rendering separately from source checks. README lists only reproducible commands. The former incomplete backend and compile-only job are retired.

### 1 — First end-to-end learning loop

- Specify a small validated lesson/exercise format (stable ID, objective, explanation, starter/example, evaluation and feedback). Content and UI remain separate.
- Implement two or three lessons using deterministic exercise types: read and predict, choose/arrange fragments, compare a result, and correct a curated example. These do not need to execute arbitrary learner text.
- Add a simple path screen, useful feedback and an independent mastery checkpoint.
- Record completion locally for one learner; support retry/reset, and make progress distinguish assisted practice from independent success.

**Done when:** a learner can complete a lesson, fail and retry, pass its independent check, reload the app and see correct progress; accessibility and mobile layout basics are checked. Test with the real UI, not only fixtures.

### 2 — Free-form coding safety decision and verification

- Decide and document the execution trust boundary before implementing the runner. Learner code is untrusted; it must not access application credentials, private data, host resources or other users' state.
- Require an independently reviewed isolation design, explicit resource limits, cancellation/timeout, safe output handling and deterministic tests. Keep evaluation results separate from application trust and do not claim a sandbox simply because syntax is filtered.
- Gate **only execution of learner-supplied code**, not code reading, curated debugging and review, test reasoning, or manually assessed writing. Those structured/manual exercise types can be used from milestone 1 onward. No execution endpoint is exposed unless the safety gate passes.
- If a verified runner is available, add free-form coding with reproducible feedback. Otherwise keep execution disabled, use structured or manual practice and record the deferred runner decision. A text editor for manual practice is not an execution environment. Keep preview feedback and independent mastery distinct.

**Done when:** one of two explicit paths is accepted: (A) reviewed isolation and expected failures are independently tested in a disposable environment, and normal correct/incorrect solutions get reproducible feedback; or (B) execution remains disabled, the decision and follow-up are documented, and structured/manual practice is verified to support the initial path. Either path permits moving to milestone 3; only path A permits running learner code. No external deployment in this milestone.

### 3 — Complete the initial TypeScript path

- Finish the 10 lessons and the gradual difficulty progression.
- Implement review of previously learned skills, a short optional diagnostic, and practice at the learner's level.
- Add curated correct/incorrect AI-style proposals and simple test-writing exercises. Independent challenges use fresh examples rather than memorized answers.
- Validate a complete learning path and review accessibility, responsive behavior and friction from real use.

**Done when:** one learner completes the path, revisits a weak skill, demonstrates the concept unaided on a new task, and can restart safely. Measure comprehension and retention; XP or lesson counts are not enough.

### 4 — AI mentor and real development practice (after MVP)

- AI coaching is optional and added only after the non-AI learning loop works. It should ask guiding questions, adapt explanations and provide graded hints without immediately revealing the solution.
- Define explicit cost controls, data boundaries and fallback behavior before any model/API integration; do not assume a ChatGPT subscription provides application API access.
- Add realistic review, debugging, refactoring, tests and small projects using previously learned foundations. Include exercises where asking AI for help is appropriate and others where the learner works independently.
- Evaluate whether the AI improves understanding, not only exercise completion.

**Done when:** assisted and unaided tasks both have clear learning outcomes, useful feedback and measured limits. Any recurring external AI cost needs a separate decision.

## Not part of MVP

- Additional languages, company source-code analysis, teams, competitive leaderboards, payment, subscriptions or enterprise integrations.
- Native mobile apps, complex infrastructure, microservices, generalized multi-tenant code hosting, or public deployment.
- No copying another learning product's UI/brand or making a catalogue of low-quality AI-generated lessons.

## Product and engineering gates

- **Correctness:** explanations and exercises are checked by a human and deterministic tests where applicable; acceptance includes meaningful wrong answers and independent transfer.
- **Security and privacy:** no actual company code, secrets or workplace credentials in exercises; local-only first, reviewed isolation before any submitted execution, explicit consent and review before any external data flow or deployment.
- **Maintainability:** keep source, curriculum data, evaluation, and progress separate; favor a small modular app over unnecessary infrastructure. Record project-specific decisions and learning.
- **Verification:** branch and scoped commits, current-head CI and actual runtime evidence, reviewed PR, then main CI. Distinguish source checks, local pilot and production readiness. Do not add a dependency or service merely because it is fashionable.

**Next action:** the owner requested shared browser progress on Mac and iPhone. Follow [shared progress design](SHARED_PROGRESS.md): SQLite persistence, private authenticated API, explicit conflict/import handling and owner-only backup/restore are implemented; the next gate is the [real Mac/iPhone pilot](DEVICE_PILOT.md). The [learner pilot](LEARNER_PILOT.md) remains required to assess usability, comprehension and retention. Do not start milestone 4 until the pilot results and a separate user decision support it. The separate safety gate remains mandatory for any later runner.
