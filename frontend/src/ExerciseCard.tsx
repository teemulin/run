import { useEffect, useRef, useState } from 'react';
import { evaluateChoice } from './lesson';
import type { AnswerResult, Exercise } from './lesson';

const kindLabels = {
  predict: 'Predict',
  review: 'Review',
  complete: 'Complete',
};

export function ExerciseCard({
  exercise,
  checkpoint,
  finalCheckpoint,
  onCorrect,
  onAnswered,
  studyMode,
  studyNextLabel,
  onRetry,
  onContinue,
}: {
  exercise: Exercise;
  checkpoint: boolean;
  finalCheckpoint: boolean;
  onCorrect?: () => void;
  onAnswered?: (answer: AnswerResult) => void;
  studyMode?: 'review' | 'diagnostic';
  studyNextLabel?: string;
  onRetry: () => void;
  onContinue: () => void;
}) {
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The answer controls become disabled or change meaning on submission.
    // Focus the result before the next action, even during a shared save.
    if (result !== null) feedback.current?.focus();
  }, [result]);

  return (
    <section className="practice-card" aria-labelledby="practice-title">
      <p className="eyebrow">
        {studyMode === 'review'
          ? 'Review practice'
          : studyMode === 'diagnostic'
            ? 'Diagnostic'
            : checkpoint
              ? 'Independent check'
              : 'Practice'}{' '}
        · {kindLabels[exercise.kind]}
      </p>
      <h2 id="practice-title">{exercise.prompt}</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (result !== null) return;
          const answer = evaluateChoice(exercise, selected);
          setResult(answer);
          if (answer) onAnswered?.(answer);
          if (answer?.correct) onCorrect?.();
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
          ref={feedback}
          tabIndex={result ? -1 : undefined}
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
            onClick={studyMode || result.correct ? onContinue : onRetry}
          >
            {studyNextLabel ??
              (result.correct
                ? checkpoint
                  ? finalCheckpoint
                    ? 'Return to path'
                    : 'Next question'
                  : 'Start independent check'
                : checkpoint
                  ? 'Back to practice'
                  : 'Try again')}
          </button>
        ) : (
          <button className="primary-button" type="submit" disabled={!selected}>
            Check answer
          </button>
        )}
      </form>
      <p className="practice-footnote">
        {studyMode
          ? 'This check supports learning; it does not change earned mastery.'
          : checkpoint
            ? 'Answer both questions without hints. A wrong answer restarts the independent check.'
            : 'Practice is for learning; a correct practice answer does not mark the lesson mastered.'}
      </p>
    </section>
  );
}
