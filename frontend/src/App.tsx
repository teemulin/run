import { useState } from 'react';
import { evaluateChoice, firstLesson } from './lesson';
import type { AnswerResult } from './lesson';

export function App() {
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<AnswerResult | null>(null);
  const lesson = firstLesson;

  function reset() {
    setSelected('');
    setResult(null);
  }

  return (
    <div className="min-h-screen">
      <header className="site-header">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <a className="brand" href="#lesson" aria-label="Rún, first lesson">
            <span className="brand-mark" aria-hidden="true">
              ᚱ
            </span>
            <span>
              Rún<span className="brand-tag">Learn to code</span>
            </span>
          </a>
          <span className="preview-badge">Foundation preview</span>
        </div>
      </header>
      <main
        id="lesson"
        className="lesson-layout mx-auto max-w-5xl px-5 py-9 sm:px-8 sm:py-14"
      >
        <section className="intro" aria-labelledby="lesson-title">
          <p className="eyebrow">
            TypeScript <span aria-hidden="true">·</span> Foundations{' '}
            <span aria-hidden="true">·</span> 01
          </p>
          <h1 id="lesson-title">{lesson.title}</h1>
          <p className="objective">{lesson.objective}</p>
          <div className="lesson-note">
            <span className="note-label">The idea</span>
            <p>{lesson.explanation}</p>
          </div>
          <div className="code-card">
            <div className="code-heading">
              <span>example.ts</span>
              <span>TypeScript</span>
            </div>
            <pre>
              <code>{lesson.code}</code>
            </pre>
          </div>
        </section>
        <section className="practice-card" aria-labelledby="practice-title">
          <p className="eyebrow">Practice · Predict</p>
          <h2 id="practice-title">{lesson.prompt}</h2>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setResult(evaluateChoice(lesson, selected));
            }}
          >
            <fieldset disabled={result !== null} className="choice-list">
              <legend className="sr-only">Choose an answer</legend>
              {lesson.choices.map((choice) => (
                <label
                  key={choice.id}
                  className={`choice ${selected === choice.id ? 'choice-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="answer"
                    value={choice.id}
                    checked={selected === choice.id}
                    onChange={() => {
                      setSelected(choice.id);
                      setResult(null);
                    }}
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
                    {result.correct ? 'Correct!' : 'Not quite yet'}
                  </strong>
                  <p>{result.explanation}</p>
                </>
              ) : null}
            </div>
            {result ? (
              <button className="primary-button" type="button" onClick={reset}>
                {result.correct ? 'Practice again' : 'Try again'}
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
          <p className="practice-footnote">
            This preview uses a curated question, not a code runner. Your answer
            is not saved yet.
          </p>
        </section>
        <footer className="lesson-footer">
          Understand the code. Then make it work.
        </footer>
      </main>
    </div>
  );
}
