# Rún validation — milestone 0

The scope is a minimal local frontend, an actual curated lesson preview and reproducible quality checks. No account, persisted progress, AI integration, unsafe exercise execution or external service is enabled. Existing historical source is preserved as reference.

## Local verification (2026-12-25)

- Base: reviewed roadmap merge `7b03b3b422ee349ef940fee13933de21ca50e0a4`; [main CI 51742863113](https://github.com/teemulin/run/actions/runs/51742863113) passed the existing backend dependency installation/audits and tracked source compilation. All 30 Git blobs and file modes verified before changes.
- Active frontend: Node 26.15.1/npm 11.21.3; locked install with peer-dependency checks and lifecycle scripts disabled, lint, Prettier, strict TypeScript check, Vitest 4/4 and Vite production build passed. Both production and full npm audits returned zero known advisories at test time; this is not a security guarantee.
- Actual built preview returned HTTP 200 on the loopback address, and only the disposable preview process was stopped. The local system Chromium wrapper had no binary; the Playwright Chromium download was blocked by the local environment, so actual browser automation was not verified locally. Hosted CI must pass the browser tests on the exact proposed commit before merge. Do not equate an HTTP response or source checks with a working browser test.
- Playwright coverage exercises the real lesson on desktop, 390px mobile and 320px narrow Chromium viewports, incorrect feedback, retry, correct feedback, reset, initial live-region presence and attributes, horizontal overflow, and actual normal-text contrast calculation. Review follow-up keeps the feedback region mounted, makes the single-column grid shrinkable and darkens footer text; computed footer contrast is approximately 5.71:1 against the page background. Browser tests still do not establish actual assistive-technology announcement or complete WCAG conformance. These are browser-size checks, not real iPhone/Safari tests.
- The first lesson uses static, curated data and pure choice-ID evaluation; no learner input is passed to the historical backend or evaluated as code. No network service, paid AI integration, credentials or application deployment included.

## Remaining gates

Exact-head hosted backend and frontend CI, current-head review, and post-merge main CI must pass. Real Mac/iPhone compatibility, full course content, progress persistence, independent mastery and free-form execution are separate subsequent milestones.
