import { useEffect, useRef, useState } from 'react';
import { evaluateChoice } from './lesson';
import type { AnswerResult, Exercise } from './lesson';

const reasoningPrompts = {
  predict: 'Trace the values and explain the result to yourself.',
  review:
    'Compare the implementation with the requirement and name an input that verifies your review.',
  complete: 'Write or say the missing statement and explain why it works.',
};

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
  const reasoningFirst = checkpoint || studyMode !== undefined;
  const [showChoices, setShowChoices] = useState(!reasoningFirst);
  const firstOption = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The answer controls become disabled or change meaning on submission.
    // Focus the result before the next action, even during a shared save.
    if (result !== null) feedback.current?.focus();
  }, [result]);

  useEffect(() => {
    if (reasoningFirst && showChoices) firstOption.current?.focus();
  }, [reasoningFirst, showChoices]);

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
      {!showChoices && (
        <div className="reasoning-pause">
          <p>Work out the answer before seeing the choices.</p>
          <p>
            {reasoningPrompts[exercise.kind]} This is your own self-check, not
            an automatically assessed answer.
          </p>
          <button
            type="button"
            className="primary-button"
            onClick={() => setShowChoices(true)}
          >
            Show answer choices
          </button>
        </div>
      )}
      {showChoices && (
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
            {exercise.choices.map((choice, index) => (
              <label
                key={choice.id}
                className={`choice ${selected === choice.id ? 'choice-selected' : ''}`}
              >
                <input
                  ref={index === 0 ? firstOption : undefined}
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
                      : 'Return to practice, review the concept, and explain the reasoning before retrying the same independent check.'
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
            <button
              className="primary-button"
              type="submit"
              disabled={!selected}
            >
              Check answer
            </button>
          )}
        </form>
      )}
      {!checkpoint && !studyMode && result === null && exercise.hint && (
        <details className="review-details practice-hint">
          <summary>Need a hint?</summary>
          <p>{exercise.hint}</p>
        </details>
      )}
      <p className="practice-footnote">
        {studyMode
          ? 'This check supports learning; it does not change passed checkpoints.'
          : checkpoint
            ? 'Answer both questions without hints. A wrong answer restarts the same independent check; try explaining the reasoning, not memorizing the choices.'
            : 'Practice is for learning; a correct practice answer does not pass the checkpoint.'}
      </p>
    </section>
  );
}
