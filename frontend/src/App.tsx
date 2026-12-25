import { useEffect, useRef, useState } from 'react';
import { lessons } from './curriculum';
import { evaluateChoice } from './lesson';
import type { AnswerResult, Exercise, Lesson } from './lesson';
import {
  emptyProgress,
  isUnlocked,
  loadProgress,
  markMastered,
  markPracticed,
  saveProgress,
} from './progress';
import type { Progress } from './progress';

const kindLabels = {
  predict: 'Predict',
  review: 'Review',
  complete: 'Complete',
};

function ExerciseCard({
  exercise,
  checkpoint,
  finalCheckpoint,
  onCorrect,
  onRetry,
  onContinue,
}: {
  exercise: Exercise;
  checkpoint: boolean;
  finalCheckpoint: boolean;
  onCorrect: () => void;
  onRetry: () => void;
  onContinue: () => void;
}) {
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<AnswerResult | null>(null);

  return (
    <section className="practice-card" aria-labelledby="practice-title">
      <p className="eyebrow">
        {checkpoint ? 'Independent check' : 'Practice'} ·{' '}
        {kindLabels[exercise.kind]}
      </p>
      <h2 id="practice-title">{exercise.prompt}</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (result !== null) return;
          const answer = evaluateChoice(exercise, selected);
          setResult(answer);
          if (answer?.correct) onCorrect();
        }}
      >
        <fieldset disabled={result !== null} className="choice-list">
          <legend className="sr-only">Choose an answer</legend>
          {exercise.choices.map((choice) => (
            <label
              key={choice.id}
              className={`choice ${selected === choice.id ? 'choice-selected' : ''}`}
            >
              <input
                type="radio"
                name="answer"
                value={choice.id}
                checked={selected === choice.id}
                onChange={() => setSelected(choice.id)}
              />
              <span>{choice.label}</span>
            </label>
          ))}
        </fieldset>
        <div
          className={
            result
              ? `feedback ${result.correct ? 'feedback-correct' : 'feedback-retry'}`
              : undefined
          }
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {result ? (
            <>
              <strong>
                {result.correct
                  ? finalCheckpoint
                    ? 'Checkpoint passed!'
                    : 'Correct!'
                  : 'Not quite yet'}
              </strong>
              <p>
                {checkpoint
                  ? result.correct
                    ? finalCheckpoint
                      ? 'You answered both independent questions correctly.'
                      : 'One correct answer. Try the next fresh example.'
                    : 'Return to practice, review the concept, and try the full independent check again.'
                  : result.explanation}
              </p>
            </>
          ) : null}
        </div>
        {result ? (
          <button
            className="primary-button"
            type="button"
            onClick={result.correct ? onContinue : onRetry}
          >
            {result.correct
              ? checkpoint
                ? finalCheckpoint
                  ? 'Return to path'
                  : 'Next question'
                : 'Start independent check'
              : checkpoint
                ? 'Back to practice'
                : 'Try again'}
          </button>
        ) : (
          <button className="primary-button" type="submit" disabled={!selected}>
            Check answer
          </button>
        )}
      </form>
      <p className="practice-footnote">
        {checkpoint
          ? 'Answer both questions without hints. A wrong answer restarts the independent check.'
          : 'Practice is for learning; a correct practice answer does not mark the lesson mastered.'}
      </p>
    </section>
  );
}

function LessonPanel({
  lesson,
  number,
  onPracticed,
  onMastered,
  onReturn,
}: {
  lesson: Lesson;
  number: number;
  onPracticed: () => void;
  onMastered: () => void;
  onReturn: () => void;
}) {
  const [checkpointIndex, setCheckpointIndex] = useState<number | null>(null);
  const [retry, setRetry] = useState(0);
  const checkpoint = checkpointIndex !== null;
  const exercise =
    checkpointIndex === null
      ? lesson.practice
      : lesson.checkpoints[checkpointIndex]!;
  const finalCheckpoint = checkpointIndex === lesson.checkpoints.length - 1;
  const lessonTitle = useRef<HTMLHeadingElement>(null);
  const checkpointTitle = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Start before the example so forward navigation includes the code.
    if (checkpointIndex === null) lessonTitle.current?.focus();
    else checkpointTitle.current?.focus();
  }, [checkpointIndex, retry]);

  return (
    <>
      <section className="intro" aria-labelledby="lesson-title">
        <p className="eyebrow">
          TypeScript · Foundations · {String(number).padStart(2, '0')}
        </p>
        <h1 id="lesson-title" ref={lessonTitle} tabIndex={-1}>
          {lesson.title}
        </h1>
        <p className="objective">{lesson.objective}</p>
        <div className="lesson-note">
          <h2 className="note-label" ref={checkpointTitle} tabIndex={-1}>
            {checkpoint
              ? `Independent check ${checkpointIndex + 1} of ${lesson.checkpoints.length}`
              : 'The idea'}
          </h2>
          <p>
            {checkpoint
              ? 'Use what you learned on a new example. No hints are shown during this check.'
              : lesson.explanation}
          </p>
        </div>
        <div className="code-card">
          <div className="code-heading">
            <span>example.ts</span>
            <span>TypeScript</span>
          </div>
          <pre tabIndex={0} aria-label="TypeScript example">
            <code>{exercise.code}</code>
          </pre>
        </div>
      </section>
      <ExerciseCard
        key={`${exercise.id}-${retry}`}
        exercise={exercise}
        checkpoint={checkpoint}
        finalCheckpoint={finalCheckpoint}
        onCorrect={() => {
          if (!checkpoint) onPracticed();
          else if (finalCheckpoint) onMastered();
        }}
        onRetry={() => {
          setCheckpointIndex(null);
          setRetry((previous) => previous + 1);
        }}
        onContinue={() => {
          if (finalCheckpoint) onReturn();
          else
            setCheckpointIndex((previous) =>
              previous === null ? 0 : previous + 1,
            );
        }}
      />
    </>
  );
}

export function App() {
  const [initial] = useState(loadProgress);
  const [progress, setProgress] = useState(initial.progress);
  const [storageStatus, setStorageStatus] = useState(initial.status);
  const [active, setActive] = useState<string | null>(null);
  const [session, setSession] = useState(0);
  const pathTitle = useRef<HTMLHeadingElement>(null);

  const activeLesson = lessons.find((lesson) => lesson.id === active);
  const allMastered = progress.mastered.length === lessons.length;

  function updateProgress(next: Progress, reset = false) {
    setProgress(next);
    // Preserve malformed or newer saved data until the learner explicitly resets it.
    if (storageStatus !== 'invalid' || reset)
      setStorageStatus(saveProgress(next));
  }

  function goToPath() {
    setActive(null);
    pathTitle.current?.focus();
  }

  function reset() {
    if (!window.confirm('Reset all Rún progress on this browser?')) return;
    updateProgress(emptyProgress(), true);
    goToPath();
    setSession((previous) => previous + 1);
  }

  return (
    <div className="min-h-screen">
      <header className="site-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <a
            className="brand"
            href="#path"
            onClick={goToPath}
            aria-label="Rún, learning path"
          >
            <span className="brand-mark" aria-hidden="true">
              ᚱ
            </span>
            <span>
              Rún<span className="brand-tag">Learn to code</span>
            </span>
          </a>
          <span className="preview-badge">Learning preview</span>
        </div>
      </header>
      <main className="lesson-layout mx-auto max-w-5xl px-5 py-9 sm:px-8 sm:py-14">
        <section id="path" className="path-card" aria-labelledby="path-title">
          <div className="path-heading">
            <div>
              <p className="eyebrow">Your learning path</p>
              <h2 id="path-title" ref={pathTitle} tabIndex={-1}>
                TypeScript foundations
              </h2>
            </div>
            <p className="path-count">
              {progress.mastered.length} of {lessons.length} mastered
            </p>
          </div>
          <ol className="path-list">
            {lessons.map((lesson, index) => {
              const unlocked = isUnlocked(progress, lesson.id);
              const status = progress.mastered.includes(lesson.id)
                ? 'Mastered'
                : progress.practiced.includes(lesson.id)
                  ? 'Practiced'
                  : unlocked
                    ? 'Ready'
                    : 'Locked';
              return (
                <li key={lesson.id}>
                  <button
                    className="path-button"
                    type="button"
                    disabled={!unlocked}
                    aria-current={active === lesson.id ? 'step' : undefined}
                    onClick={() => {
                      setActive(lesson.id);
                      setSession((previous) => previous + 1);
                    }}
                  >
                    <span className="path-number">{index + 1}</span>
                    <span className="path-label">
                      <strong>{lesson.title}</strong>
                      <span>{status}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {allMastered && (
            <p className="path-complete">
              All {lessons.length} introductory lessons mastered. Revisit any
              lesson to practice.
            </p>
          )}
          <div className="path-settings">
            <p className="storage-message" aria-live="polite">
              {storageStatus === 'ok'
                ? 'Progress stays in this browser.'
                : storageStatus === 'invalid'
                  ? 'Saved progress could not be read. Practice in this session or reset to replace the saved data.'
                  : 'Browser storage is unavailable. Progress may be lost on reload.'}
            </p>
            <button type="button" className="secondary-button" onClick={reset}>
              Reset progress
            </button>
          </div>
        </section>
        {activeLesson ? (
          <LessonPanel
            key={`${activeLesson.id}-${session}`}
            lesson={activeLesson}
            number={lessons.indexOf(activeLesson) + 1}
            onPracticed={() =>
              updateProgress(markPracticed(progress, activeLesson.id))
            }
            onMastered={() =>
              updateProgress(markMastered(progress, activeLesson.id))
            }
            onReturn={goToPath}
          />
        ) : (
          <section className="path-intro">
            <h1>Small steps. Real understanding.</h1>
            <p className="objective">
              Choose an available lesson, practice with feedback, then prove
              what you know on two new examples.
            </p>
            <p>
              These curated examples are read and reviewed, never executed. No
              account or external service is needed.
            </p>
          </section>
        )}
        <footer className="lesson-footer">
          Understand the code. Then make it work.
        </footer>
      </main>
    </div>
  );
}
