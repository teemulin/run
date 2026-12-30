# Learning evidence design

The existing path remains ten lessons and two checkpoints per lesson. The quiz records a passed checkpoint, not mastery or independently produced code. Keep the existing persisted `mastered` field and IDs for compatibility; revise the visible labels and explanations only.

## Approach

- A larger adaptive question engine could diversify every retry, but adds curriculum and progress complexity before the first learner pilot. A fully free-form grader or execution environment is out of scope.
- Instead, use a small deliberate reasoning pause before showing checkpoint choices. Prompt the learner to predict, review or write the solution first; choices appear only on request, and the same check restarts after a wrong answer. This is self-explanation, not validated free-form grading. Repeated questions remain possible.
- Add authored practice hints (not available during checks) and three optional no-option transfer tasks with hidden worked examples. They never store an answer, execute code, or grant progress.
- Clarify prerequisites and ambiguous requirements in the existing curriculum. No new dependencies, backend changes, learner-data transfer or changes to progression, review ordering, reset or sync semantics.

## Acceptance

Keyboard and touch users can reveal choices and answer, focus moves appropriately, wrong checkpoints still restart without unlocking the next lesson, and old saved progress is unchanged. Hints and transfer answers stay hidden until requested. Static authored examples and answer keys are accurate. Verify real Chromium desktop and narrow/mobile viewport paths, existing shared loopback HTTPS tests and typecheck/build/lint. A real learner/device pilot is still required; no assertion of retention.
