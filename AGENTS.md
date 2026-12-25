# Rún project guidance

Follow the [vision](docs/VISION.md) and [roadmap](docs/ROADMAP.md). Keep the app personal-first, small and local until there is evidence that more infrastructure is needed. Keep the active frontend and private progress service independent of historical prototype code; the old execution backend is retired. Do not copy private development-tool content, secrets, workplace data or learner data into this public repository.

Use strict TypeScript, two-space indentation, single quotes and semicolons. Prefer small components, accessible HTML and clear validated data. Keep lesson content, evaluation and progress separate. Tests should exercise correct, incorrect and invalid inputs and the actual learner pathway. Do not claim a completed milestone from compilation alone.

Learner code is untrusted. Do not enable execution, restore the historical execution service or expose its endpoints until a separately reviewed isolation decision and acceptance tests have passed. Do not add a paid model or external learning-data transfer without an explicit decision. Static examples remain data, never evaluated by the frontend.

Use focused branches, clear commits and reviewed PRs; never update main directly. Follow current stable compatible dependencies, locked installations, audits, lint, formatting, strict typecheck, unit tests, build and actual browser checks. Inspect CI and review status for the exact proposed commit; fix real findings and request re-review. Verify main after user merge before dependent work. Document project-specific decisions and actual evidence; do not imply that local tests prove production or device readiness.
