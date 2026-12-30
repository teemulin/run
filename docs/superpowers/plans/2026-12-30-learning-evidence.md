# Learning Evidence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Improve reasoning-first practice and honest progress labels without changing storage or introducing an execution engine.

**Architecture:** Curated lesson data provides hints and selected self-check examples. The existing card hides checkpoint options until an explicit reveal; all persisted IDs and state transitions are unchanged.

**Tech Stack:** React, strict TypeScript, Vitest, Chromium Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-learning-evidence-design.md`

## Global Constraints

- Retain ten lessons and two checkpoints each; retain progress format/IDs and review behavior.
- Never execute learner code, store self-check answers, or use external services; no dependencies/backend changes.
- Preserve keyboard accessibility and all current browser viewports.

## Review Focus

- Existing v1 mastery imports must still unlock precisely the same lessons and show honest checkpoint status.
- A wrong checkpoint cannot award progression; returning to practice must reset the reveal state.
- Practice disclosures must not display answers until requested or grant progress.
- Hidden choices must not remain keyboard-accessible; reveal moves focus to the first option.
- Narrow mobile and 200% text must reflow without horizontal page overflow.

## Task 1: Learning interface

**Files:** `frontend/src/{App,ExerciseCard,StudyChecks,SharedApp}.tsx`, `frontend/src/styles.css`, `frontend/src/lesson.ts`, `frontend/tests/{e2e/lesson,shared/sync}.spec.ts`.

- [x] Add failing browser regression for checkpoint choice reveal, hidden answers, self-check progress, retry and unchanged saved progress.
- [x] Run the new regression and observe it fail on the original user flow.
- [x] Add optional `Exercise.hint`, optional `Lesson.transfer` (`prompt`, `code`, `exampleAnswer`) and minimal markup; enforce the requested reasoning-before-options and change visible mastery copy to checkpoint-passed.
- [x] Adapt existing browser helpers to reveal choices; preserve existing interaction/state checks, update only visible strings.
- [x] Run the targeted and full browser suites; verify old v1 progress and shared conflict/import.

## Task 2: Curated content

**Files:** `frontend/src/{curriculum,curriculum-advanced,skill-questions,lesson.test}.ts`, README and learner pilot.

- [x] Add failing data tests for specific clarity fixes, required practice hints, transfer example integrity and unchanged answer keys.
- [x] Author hints, three transfer examples, correct syntax explanations and two ambiguous requirements without changing tested IDs.
- [x] Run unit, lint, formatting, build, server and browser suites; record precise limitations in docs and review diff.
- [ ] Commit and propose a PR; verify CI and request review, no merge.
