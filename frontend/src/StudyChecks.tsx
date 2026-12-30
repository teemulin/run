import { useEffect, useRef, useState } from 'react';
import { lessons } from './curriculum';
import { diagnosticQuestions, reviewQuestions } from './skill-questions';
import { diagnosticSummary, reviewQueue } from './review';
import type { DiagnosticAnswer } from './review';
import type { Progress } from './progress';
import { ExerciseCard } from './ExerciseCard';

export type StudyMode =
  { kind: 'review'; lessonId: string } | { kind: 'diagnostic' };

function lessonName(id: string): string {
  return lessons.find((lesson) => lesson.id === id)?.title ?? id;
}

export function StudyMenu({
  progress,
  onStart,
}: {
  progress: Progress;
  onStart: (mode: StudyMode) => void;
}) {
  const queue = reviewQueue(progress);
  const next = queue[0];
  return (
    <section className="path-card study-menu" aria-labelledby="study-title">
      <h2 id="study-title">Review and optional diagnostic</h2>
      <p className="storage-message">
        Review skills with passed checkpoints using separate examples. Missed
        review answers come first, then new reviews, then older reviewed skills.
      </p>
      {next ? (
        <>
          <p className="review-recommendation">
            Recommended: {lessonName(next.lessonId)} · {next.status}
          </p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => onStart({ kind: 'review', lessonId: next.lessonId })}
          >
            Start recommended review
          </button>
          <details className="review-details">
            <summary>
              All skills with passed checkpoints ({queue.length})
            </summary>
            <ul className="review-list">
              {queue.map((entry) => (
                <li key={entry.lessonId}>
                  <button
                    type="button"
                    className="path-button"
                    onClick={() =>
                      onStart({ kind: 'review', lessonId: entry.lessonId })
                    }
                  >
                    <span className="path-label">
                      <strong>Review {lessonName(entry.lessonId)}</strong>
                      <span>{entry.status}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="review-recommendation">
          Pass your first checkpoint to unlock review.
        </p>
      )}
      <p className="storage-message">
        The optional five-question diagnostic suggests where to practice; it
        never unlocks lessons or changes passed checkpoints.
      </p>
      <button
        type="button"
        className="secondary-button"
        onClick={() => onStart({ kind: 'diagnostic' })}
      >
        Start diagnostic
      </button>
    </section>
  );
}

export function StudyPanel({
  mode,
  progress,
  onReview,
  onReturn,
}: {
  mode: StudyMode;
  progress: Progress;
  onReview: (id: string, correct: boolean) => void;
  onReturn: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<DiagnosticAnswer[]>([]);
  const title = useRef<HTMLHeadingElement>(null);
  const question =
    mode.kind === 'review'
      ? reviewQuestions.find(
          (item) =>
            item.lessonId === mode.lessonId &&
            progress.mastered.includes(item.lessonId),
        )
      : diagnosticQuestions[index];

  useEffect(() => {
    title.current?.focus();
  }, [index]);

  if (!question) {
    const summary = diagnosticSummary(answers, progress);
    return (
      <section className="path-card" aria-labelledby="check-summary">
        <h1 id="check-summary" tabIndex={-1} ref={title}>
          {mode.kind === 'diagnostic'
            ? 'Diagnostic result'
            : 'Review unavailable'}
        </h1>
        {mode.kind === 'diagnostic' && (
          <>
            <p className="objective">
              {summary.correct} of {diagnosticQuestions.length} correct
            </p>
            {summary.gaps.length > 0 ? (
              <>
                <p>Topics to revisit:</p>
                <ul className="diagnostic-gaps">
                  {summary.gaps.map((id) => (
                    <li key={id}>{lessonName(id)}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p>
                No gap detected in these five examples. This is not a full skill
                assessment.
              </p>
            )}
            {summary.recommendation && (
              <p className="review-recommendation">
                Recommended next lesson: {lessonName(summary.recommendation)}
              </p>
            )}
            <p>
              Diagnostic answers are not saved and do not change passed
              checkpoints.
            </p>
          </>
        )}
        <button type="button" className="secondary-button" onClick={onReturn}>
          Return to path
        </button>
      </section>
    );
  }

  const next = () => {
    if (mode.kind === 'review') onReturn();
    else setIndex((previous) => previous + 1);
  };

  return (
    <>
      <section className="intro" aria-labelledby="study-question-title">
        <button
          type="button"
          className="secondary-button lesson-back"
          onClick={onReturn}
        >
          Back to learning path
        </button>
        <p className="eyebrow">
          {mode.kind === 'review'
            ? 'Review a skill with a passed checkpoint'
            : `Diagnostic ${index + 1} of ${diagnosticQuestions.length}`}
        </p>
        <h1 id="study-question-title" ref={title} tabIndex={-1}>
          {lessonName(question.lessonId)}
        </h1>
        <p className="objective">
          Try this separate example without hints. The result will not change
          your passed checkpoints.
        </p>
        <div className="code-card">
          <div className="code-heading">
            <span>example.ts</span>
            <span>TypeScript</span>
          </div>
          <pre tabIndex={0} aria-label="TypeScript example">
            <code>{question.exercise.code}</code>
          </pre>
        </div>
      </section>
      <ExerciseCard
        key={question.exercise.id}
        exercise={question.exercise}
        checkpoint={false}
        finalCheckpoint={false}
        studyMode={mode.kind}
        studyNextLabel={
          mode.kind === 'review'
            ? 'Return to review queue'
            : index === diagnosticQuestions.length - 1
              ? 'See diagnostic result'
              : 'Next question'
        }
        onAnswered={(answer) => {
          if (mode.kind === 'review')
            onReview(question.lessonId, answer.correct);
          else
            setAnswers((previous) => [
              ...previous,
              { lessonId: question.lessonId, correct: answer.correct },
            ]);
        }}
        onContinue={next}
        onRetry={next}
      />
    </>
  );
}
