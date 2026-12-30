import { useEffect, useRef, useState } from 'react';
import { lessons } from './curriculum';
import { ExerciseCard } from './ExerciseCard';
import { StudyPanel, StudyMenu } from './StudyChecks';
import type { StudyMode } from './StudyChecks';
import { recordReview } from './review';
import type { Lesson } from './lesson';
import {
  emptyProgress,
  isUnlocked,
  loadProgress,
  markMastered,
  markPracticed,
  saveProgress,
} from './progress';
import type { Progress } from './progress';
import type { ReactNode } from 'react';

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
        <button
          type="button"
          className="secondary-button lesson-back"
          onClick={onReturn}
        >
          Back to learning path
        </button>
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
              ? 'Use what you learned on the checkpoint example. No hints are shown during this check.'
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
      {!checkpoint && lesson.transfer && (
        <section
          className="path-card self-check"
          aria-labelledby="transfer-title"
        >
          <h2 id="transfer-title">Try without choices</h2>
          <p>
            Optional self-check: write your answer on paper or explain it aloud.
            No answer is stored or graded, and opening the example does not
            award progress.
          </p>
          <p>{lesson.transfer.prompt}</p>
          <div className="code-card">
            <pre tabIndex={0} aria-label="Self-check example">
              <code>{lesson.transfer.code}</code>
            </pre>
          </div>
          <details className="review-details">
            <summary>Compare your reasoning</summary>
            <p>{lesson.transfer.exampleAnswer}</p>
          </details>
        </section>
      )}
    </>
  );
}

export function App() {
  const [initial] = useState(loadProgress);
  const [progress, setProgress] = useState(initial.progress);
  const [storageStatus, setStorageStatus] = useState(initial.status);
  function updateProgress(next: Progress, reset = false) {
    setProgress(next);
    if (storageStatus !== 'invalid' || reset)
      setStorageStatus(saveProgress(next));
  }
  return (
    <LearningApp
      progress={progress}
      updateProgress={updateProgress}
      storageMessage={
        storageStatus === 'ok'
          ? 'Progress stays in this browser.'
          : storageStatus === 'invalid'
            ? 'Saved progress could not be read. Practice in this session or reset to replace the saved data.'
            : 'Browser storage is unavailable. Progress may be lost on reload.'
      }
      extraSettings={
        <button
          type="button"
          className="secondary-button"
          disabled={storageStatus === 'invalid'}
          onClick={() => exportProgress(progress)}
        >
          Export progress
        </button>
      }
    />
  );
}

function exportProgress(progress: Progress) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'run-progress.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LearningApp({
  progress,
  updateProgress,
  storageMessage,
  shared = false,
  blocked = false,
  controls,
  extraSettings,
}: {
  progress: Progress;
  updateProgress: (next: Progress, reset?: boolean) => void;
  storageMessage: string;
  shared?: boolean;
  blocked?: boolean;
  controls?: ReactNode;
  extraSettings?: ReactNode;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [study, setStudy] = useState<StudyMode | null>(null);
  const [session, setSession] = useState(0);
  const pathTitle = useRef<HTMLHeadingElement>(null);

  const activeLesson = lessons.find((lesson) => lesson.id === active);
  const allMastered = progress.mastered.length === lessons.length;

  function goToPath() {
    setActive(null);
    setStudy(null);
    pathTitle.current?.focus();
  }

  function reset() {
    if (
      !window.confirm(
        shared
          ? 'Reset shared Rún progress on all devices?'
          : 'Reset all Rún progress on this browser?',
      )
    )
      return;
    updateProgress(emptyProgress(), true);
    goToPath();
    setSession((previous) => previous + 1);
  }

  return (
    <div className="min-h-screen">
      <header className="site-header">
        <div className="header-layout mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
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
          <span className="preview-badge">
            {shared ? 'Shared progress' : 'Learning preview'}
          </span>
        </div>
      </header>
      <main className="lesson-layout mx-auto max-w-5xl px-5 py-9 sm:px-8 sm:py-14">
        {controls}
        <fieldset className="learning-controls" disabled={blocked}>
          <legend className="sr-only">Learning path controls</legend>
          <section id="path" className="path-card" aria-labelledby="path-title">
            <div className="path-heading">
              <div>
                <p className="eyebrow">Your learning path</p>
                <h2 id="path-title" ref={pathTitle} tabIndex={-1}>
                  TypeScript foundations
                </h2>
              </div>
              <p className="path-count">
                {progress.mastered.length} of {lessons.length} checkpoints
                passed
              </p>
            </div>
            <ol className="path-list">
              {lessons.map((lesson, index) => {
                const unlocked = isUnlocked(progress, lesson.id);
                const status = progress.mastered.includes(lesson.id)
                  ? 'Checkpoint passed'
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
                        setStudy(null);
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
                All {lessons.length} introductory checkpoints passed. Revisit
                any lesson to practice. Passing a checkpoint is not proof of
                mastery.
              </p>
            )}
            <div className="path-settings">
              <p className="storage-message" aria-live="polite">
                {storageMessage}
              </p>
              <button
                type="button"
                className="secondary-button"
                onClick={reset}
              >
                Reset progress
              </button>
              {extraSettings}
            </div>
          </section>
          {study ? (
            <StudyPanel
              key={session}
              mode={study}
              progress={progress}
              onReview={(id, correct) =>
                updateProgress(recordReview(progress, id, correct))
              }
              onReturn={goToPath}
            />
          ) : activeLesson ? (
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
            <>
              <StudyMenu
                progress={progress}
                onStart={(mode) => {
                  setActive(null);
                  setStudy(mode);
                  setSession((previous) => previous + 1);
                }}
              />
              <section className="path-intro">
                <h1>Small steps. Real understanding.</h1>
                <p className="objective">
                  Choose an available lesson, practice with feedback, then try
                  to explain your reasoning before choosing answers on two
                  examples. A passed checkpoint is not proof of mastery.
                </p>
                <p>
                  These curated examples are read and reviewed, never executed.{' '}
                  {shared
                    ? 'Progress is saved to your private server.'
                    : 'No account or external service is needed.'}
                </p>
              </section>
            </>
          )}
        </fieldset>
        <footer className="lesson-footer">
          Understand the code. Then make it work.
        </footer>
      </main>
    </div>
  );
}
