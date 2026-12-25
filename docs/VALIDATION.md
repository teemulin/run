# Rún validation

## Milestone 0 — application foundation

The scope is a minimal local frontend, an actual curated lesson preview and reproducible quality checks. No account, persisted progress, AI integration, unsafe exercise execution or external service is enabled. Existing historical source is preserved as reference.

## Local verification (2026-12-25)

- Base: reviewed roadmap merge `7b03b3b422ee349ef940fee13933de21ca50e0a4`; [main CI 51742863113](https://github.com/teemulin/run/actions/runs/51742863113) passed the existing backend dependency installation/audits and tracked source compilation. All 30 Git blobs and file modes verified before changes.
- Active frontend: Node 26.15.1/npm 11.21.3; locked install with peer-dependency checks and lifecycle scripts disabled, lint, Prettier, strict TypeScript check, Vitest 4/4 and Vite production build passed. Both production and full npm audits returned zero known advisories at test time; this is not a security guarantee.
- Actual built preview returned HTTP 200 on the loopback address, and only the disposable preview process was stopped. The local system Chromium wrapper had no binary; the Playwright Chromium download was blocked by the local environment, so actual browser automation was not verified locally. Hosted CI must pass the browser tests on the exact proposed commit before merge. Do not equate an HTTP response or source checks with a working browser test.
- Playwright coverage exercises the real lesson on desktop, 390px mobile and 320px narrow Chromium viewports, incorrect feedback, retry, correct feedback, reset, initial live-region presence and attributes, horizontal overflow, and actual normal-text contrast calculation. Review follow-up keeps the feedback region mounted, makes the single-column grid shrinkable and darkens footer text; computed footer contrast is approximately 5.71:1 against the page background. Browser tests still do not establish actual assistive-technology announcement or complete WCAG conformance. These are browser-size checks, not real iPhone/Safari tests.
- The first lesson uses static, curated data and pure choice-ID evaluation; no learner input is passed to the historical backend or evaluated as code. No network service, paid AI integration, credentials or application deployment included.

## Milestone 0 outcome

[Main CI 51749970440](https://github.com/teemulin/run/actions/runs/51749970440) on merge `dbf6b747f0451a3a2280c5ed5c79ca79f1ba9a0f` completed both jobs successfully, including real desktop/mobile Chromium checks.

## Milestone 1 — first learning loop

- A small typed curriculum separates lesson content, evaluation and progress. Three lessons cover expressions, conditions and functions; each has one guided practice exercise and two distinct checkpoint examples. Choice IDs are compared deterministically: no submitted code is evaluated or sent to a service.
- A lesson unlocks only after the previous checkpoint is passed. Correct practice is persisted separately, and both checkpoint questions must be answered correctly in one attempt. A wrong checkpoint answer returns to practice and restarts the check without revealing the correct answer. Repeated attempts are supported; completion is evidence of answering these curated questions, not a certification of independent skill or long-term retention.
- Versioned local storage validates known lesson IDs and sequential state. Unknown or invalid saved data is preserved until explicit reset; unavailable reads/writes fall back to in-memory progress with a warning. Only Rún's progress key is written, and reset requires confirmation. One active tab is the supported usage; no cross-tab synchronization, account, backup or cloud sync exists.
- Local QA: exact main base, all 48 source blobs and file modes verified; Node 26.15.1/npm 11.21.3; locked install with peer-dependency checks and lifecycle scripts disabled; formatting, lint, strict typecheck, 10 unit tests and production build passed.
- Hosted browser suite covers incorrect and correct practice, checkpoint failure and restart, a complete three-lesson path, reload, reset confirmation, unreadable saved data, failed storage writes, focus and narrow-width overflow. Review follow-up focuses the lesson heading on entry/retry and the checkpoint heading before the updated code; a keyboard regression checks focus and forward Tab navigation at all three viewport sizes. Browser tests are required on the exact proposed head. They do not prove screen-reader announcements or actual iPhone/Safari accessibility.
- Historical code and backend remain inactive; no new dependencies, paid integration, external learner data flow, deployment or submitted-code execution.

## Milestone 1 outcome

[Main CI 51757278273](https://github.com/teemulin/run/actions/runs/51757278273) on merge `4f71f1adc2fa5392aa27ef7e6b61ad2c3a7a9756` passed both jobs; 10 unit and 18 real Chromium tests passed, with zero known audit advisories at test time. Current-head Copilot review recommended approval, with the focus finding resolved.

## Milestone 2 — structured/manual practice decision

See [execution decision](EXECUTION_DECISION.md). The existing full-path browser test is extended to allow only local preview assets, record and block unintended HTTP and WebSocket requests, and verify completion and reloaded progress. This checks only the exercised path in Chromium, not an isolation mechanism. Neither historical backend execution nor submitted learner code is enabled.

## Milestone 2 outcome

[Main CI 51761390053](https://github.com/teemulin/run/actions/runs/51761390053) on merge `9a202d77215796b863695ce6daf1c3b0eaa04d10` passed both jobs: 10 unit and 18 real Chromium tests, including the local-only full path, audits zero known vulnerabilities at test time. The reviewed structured/manual decision is accepted; submitted-code execution stays disabled.

## Milestone 3A — ten lessons

The first three lesson IDs, questions and answer IDs are unchanged. Seven authored lessons extend the path in roadmap order. Each has one practice example and two distinct independent checkpoint examples. Choice explanations are specific to the misconception, and AI-style review includes both faulty and correct proposals and test selection. Source remains static data, never executed.

Version 1 local practice/mastery remains a sequential prefix; a former completed three-lesson path now unlocks lesson four. Unit and browser regressions use the actual previous IDs and verify reload after advancing. The full-path browser regression covers all ten lessons and blocks unexpected HTTP/WebSocket requests. Local Node 26.15.1 QA passed (lint, formatting, strict typecheck, 11 unit tests, production build); 21 browser tests discovered. Hosted current-head CI and actual browser checks, then review, must pass before merge.

## Milestone 3A outcome

[Main CI 51764964601](https://github.com/teemulin/run/actions/runs/51764964601) on merge `b4345c176faafd6eba33356005df0151e2950c94` passed both jobs: 11 unit tests, 21 real Chromium checks, audits zero known vulnerabilities at test time. Current-head Copilot recommended approval with no open findings.

## Milestone 3B — review and optional diagnostic

Ten fresh review examples cover all lesson topics, plus five distinct diagnostic examples. The queue is current-result-based, not an optimized spaced repetition system: missed reviews first, then mastered-but-unreviewed skills, then previously correct reviews in oldest-first order. An answer updates only that skill's latest review record; diagnostic results are session-only recommendations and never unlock lessons, change mastery, or write progress. The optional `reviews` array in version 1 progress is validated against mastered IDs, with explicit reset for invalid/unknown saved data; older progress without reviews remains valid. Reset clears progress and reviews together.

Browser tests cover review priority after a wrong answer, correct review, reload, reset, and a mixed diagnostic result that recommends a topic without changing prior saved progress. The local-only network guard covers the new flows as well. Local Node 26.15.1 QA passed lint, format, strict typecheck, 17 unit tests and production build; 27 browser tests discovered. Hosted exact-head CI must pass before merge. These are mechanics checks, not demonstrated human learning.

## Remaining gates

Milestone 3B review and main CI followed by the [learner pilot](LEARNER_PILOT.md) are required to evaluate usability, comprehension and retention. Real Mac/iPhone testing and any future separately verified free-form runner remain distinct. Do not start milestone 4 or paid AI integration automatically.

## Shared progress foundation

[Main CI 51768475608](https://github.com/teemulin/run/actions/runs/51768475608) on merge `eb821d60829cefd85a4243bb38c282c05f5f4005` passed both jobs: 17 unit tests, 27 real Chromium tests, audits zero known vulnerabilities at test time. The owner requested a shared Mac/iPhone browser experience; [SHARED_PROGRESS.md](SHARED_PROGRESS.md) defines the staged design. This PR adds an actual SQLite repository without connecting it to the browser or starting an HTTP service. Real temporary-file tests cover migration/reopen, stale revision with two connections, invalid inputs, unknown migration versions and corrupt payload preservation. Local Node 26.15.1 locked install with lifecycle scripts disabled succeeded: 5/5 actual SQLite tests, server audits zero known vulnerabilities, frontend lint/format (including shared/server), strict typecheck, 17/17 units and build. A local loopback Vite development-server request to the shared model returned HTTP 200. Hosted Linux/macOS persistence CI and browser regression are required on the exact head; real Mac/iPhone and authentication/sync are separate gates. The existing learner pilot is still pending.

## Shared progress private service

[Main CI 51780287568](https://github.com/teemulin/run/actions/runs/51780287568) on merge `ec60e6baadf75f9049d12188dc9453b5990e9e2f` completed all four jobs, including 17 frontend units, 27 real Chromium checks and five SQLite tests each on Linux and macOS ARM64. Current-head Copilot recommended approval without open issues. This change adds the private API foundation, not browser sync or deployment. Its service tests exercise the real loopback HTTP interface with synthetic private-proxy context, a temporary SQLite file, two authenticated sessions, revision conflict and reset, logout, session expiration, cooldown, private data permissions, bounded requests and a static file allowlist. No learner-code execution, credentials, actual external proxy or device tests occur; the existing browser-local preview remains unchanged. Local Node 26.15.1: frontend QA (17 unit tests and build), storage/service lint and formatting and 9/9 real server tests passed. A disposable HOME and actual CLI entry point initialized a synthetic password, started the built frontend on loopback, served index and both Vite assets, authenticated, loaded revision zero, logged out, confirmed rejection after logout, verified database mode 0600, and stopped cleanly. The hosted current-head CI and review are required before merge.

## Shared browser login and synchronization

[Main CI 51784541944](https://github.com/teemulin/run/actions/runs/51784541944) on merge `75d67320ddce4b49c6c5efb92919026771e53e82` passed all four jobs: 17 frontend units, 27 Chromium viewport tests, 9 real SQLite/HTTP tests each on Linux and macOS ARM64, and zero known audit advisories. Current-head Copilot recommended approval without open findings.

This branch adds an explicit server-provided shared-mode marker, single-owner login/logout UI, known-revision server snapshots, serialized saves, paused learning during failed/unconfirmed writes, tab-scoped draft recovery, visible conflicts, explicit import, local export and shared reset. No arbitrary learner-code execution or external AI service. Local Vite preview remains separate. Tested Node 26.15.1: frontend lint, formatting, strict typecheck, 20 unit tests and production build; 9 real SQLite/HTTP tests. A disposable trusted-by-Node test TLS certificate and real private CLI-proxy fixture served the built index/JS/CSS, rejected unauthenticated access, logged in, saved, rejected stale revision, and logged out. Browser test discovery: 30 existing/local export and 6 new real shared-mode Chromium tests; local Chromium binary is unavailable, so hosted exact-head CI must run them. The real Mac/iPhone Safari/private-network pilot, backup/restore and actual learner acceptance remain separate.

### Shared sync review follow-up

The initial hosted PR #18 [CI run 51786537397](https://github.com/teemulin/run/actions/runs/51786537397) on `abeaa0247097ab21e7d436c9222bfde430cc6035` passed the 20 units, 30 local and 6 real shared Chromium tests and 9 server tests on each OS, with zero known audit advisories. Review identified real additional cases: an older asynchronous file read must not replace a later selection; a successful retry must leave any previously active learning session; explicit confirmed conflict replacement must still CAS-check an intervening write; malformed success confirmations must retain the pending draft and block learning. The follow-up adds actual browser regressions for all four and a response-validation unit test. The next exact-head CI must verify them before merge.

The first review-fix CI run 51788428860 passed all 30 local Chromium tests and 12/15 shared tests. The three remaining viewport runs failed on the same Playwright strict-selector ambiguity: the successful save status and explanatory paragraph both contained the text “Saved to your private server.” The follow-up asserts the exact status text rather than weakening the checks; the complete browser suite must pass on the new head.

CI run [51789222616](https://github.com/teemulin/run/actions/runs/51789222616) on `68fa3d6e9da106d4d55869d51bbd382e964ac841` passed 21 units, 30 local and 15 shared Chromium cases, 9 real server tests on each OS, and zero known audit advisories at test time. The macOS runner initially cancelled before logging; its targeted retry passed. The renewed review confirmed all four original findings resolved and requested a return-to-tab regression. The added two-device test drives the document visibility boundary deterministically in real Chromium, verifies a changed remote path through the real TLS/SQLite fixture, then verifies no GET or PUT is issued on a return to a tab with an unconfirmed draft, that the draft and revision remain intact, and that explicit discard loads the current remote progress. Native OS tab switching still requires real-device testing. Local Chromium's wrapper cannot launch its absent binary; hosted CI must execute all 18 shared Chromium cases on the new exact head.

## Retire the unused execution backend

[Main CI 51795679600](https://github.com/teemulin/run/actions/runs/51795679600) on merge `8916f109d03d176bb2fee5677ddda8cd639d56e5` passed all four former jobs: 21 unit, 30 local and 18 shared Chromium tests and nine server tests on each OS, with zero known audit advisories. PR #18 received Copilot's approval recommendation with no open findings. The reviewed cleanup removes only the incomplete historical `backend/` tree and its obsolete CI and Dependabot entries, preserving Git history, the active frontend and private service, and the historical frontend prototype. The three remaining CI jobs retain the same names, locked installs, audits, frontend checks, both real browser suites and Linux/macOS storage tests. The execution safety gate is unchanged: no learner code is executed. New exact-head CI and review must pass, and the active main ruleset must require the three remaining jobs before merge.


## Private progress maintenance

[Main CI 51802613009](https://github.com/teemulin/run/actions/runs/51802613009) on cleanup merge `408302012bbb7d84f1b4595a78327b4cabae2432` passed all three active jobs and 87 tests (21 unit, 30 local and 18 shared Chromium, nine server on each OS); zero known audit advisories. The retired backend tree is absent and obsolete dependency PRs #10/#11 are closed. Main requires all three actual jobs sourced from GitHub Actions, with the remaining PR protections unchanged.

The maintenance branch adds no dependency, public endpoint or learner-code execution. Owner-only commands back up the real SQLite database to a distinct validated file, refuse live maintenance via the service's exclusive lock, and restore validated progress as a new monotonic revision after creating a pre-restore safety backup. Tests cover real snapshots, missing/corrupt live data, permissions, path and link rejection, previous snapshot and password preservation, and actual CLI arguments and locks. A WAL regression first exposed a non-standalone copied file; the fix normalizes the verified backup to DELETE journal mode and tests committed WAL data without sidecars. Local Node 26.15.1 frontend QA (21 units, strict lint/format/typecheck/build), 15 real server tests and 21 shared Chromium test discovery passed. A separate disposable actual HTTPS/CLI test proved live maintenance refusal, stop, backup, restart, reset, restore and re-authenticated recovered progress. An added shared browser test exercises running-service refusal and restored learning path after actual service restart. Local browser binary is unavailable; hosted exact-head CI must run all shared and local browser cases, plus Linux/macOS storage tests. Mac/iPhone acceptance remains pending.

## Mobile and keyboard pilot readiness

[Main CI 51807394135](https://github.com/teemulin/run/actions/runs/51807394135) on merge `a2b0db2b8fd58bd8e83316e5b074e23708283a2b` passed all three required jobs, 102 test runs (21 units, 30 local and 21 shared Chromium, 15 real server tests each on Linux and macOS); all dependency audits returned zero known vulnerabilities at the time. Current-head Copilot recommended approval with no open issues.

The responsive refinement keeps the existing visual style and native controls, adds a back-to-path action for an active exercise or study session, enlarges disclosure and file-selection targets, permits header wrapping and code-only horizontal scrolling, moves keyboard focus to feedback and remounted shared controls, and exercises actual touch-emulated viewports and enlarged root text. The new browser cases check keyboard navigation, target sizes, larger text reflow, touch taps, private login, failed save and explicit retry focus. These are Chromium checks, not physical-device acceptance or a complete accessibility audit. [The device pilot checklist](DEVICE_PILOT.md) is a separate manual gate; no real Mac/iPhone or Tailscale setup has been changed. Local Node 26.15.1 frontend QA (21 unit tests, lint, formatting, strict typecheck and production build) passed; 36 local and 24 shared Chromium cases were discovered. Local browser binary remains unavailable, so exact-head hosted CI must execute the real browser suites before merge.

The initial PR #21 CI run 51810137941 reproduced horizontal page overflow at 200% root text in both touch-emulated mobile widths before an exercise opened (34/36 local browser runs passed; both storage jobs succeeded). The follow-up permits prose wrapping without compromising code line scrolling, bounds flex children and reduces narrow-screen padding, retains the exact 200% test, and adds overflow-box diagnostics. Hosted CI must confirm both widths and the complete shared suite on the exact new head.
