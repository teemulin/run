import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { LearningApp } from './App';
import { lessons } from './curriculum';
import { loadProgress, parseProgress } from './progress';
import type { Progress } from './progress';
import {
  ApiError,
  equalProgress,
  fetchProgress,
  login,
  logout,
  putProgress,
  readDraft,
  storeDraft,
} from './shared-progress';
import type { Draft, Snapshot } from './shared-progress';

function describe(progress: Progress) {
  return `${progress.mastered.length} checkpoint${progress.mastered.length === 1 ? '' : 's'} passed, ${progress.practiced.length} practiced, ${progress.reviews?.length ?? 0} reviews`;
}

function describeLesson(progress: Progress, lessonId: string): string {
  const status = progress.mastered.includes(lessonId)
    ? 'Checkpoint passed'
    : progress.practiced.includes(lessonId)
      ? 'Practiced'
      : 'Not started';
  const reviewIndex =
    progress.reviews?.findIndex((record) => record.lessonId === lessonId) ?? -1;
  const review = progress.reviews?.[reviewIndex];
  return review
    ? `${status}, ${review.correct ? 'correct' : 'incorrect'} review (saved order ${reviewIndex + 1})`
    : `${status}, no review`;
}

function ProgressDifferences({
  pending,
  server,
}: {
  pending: Progress;
  server: Progress;
}) {
  const differences = lessons
    .map((lesson) => ({
      lesson,
      pending: describeLesson(pending, lesson.id),
      server: describeLesson(server, lesson.id),
    }))
    .filter((entry) => entry.pending !== entry.server);
  return (
    <section
      className="min-w-0 basis-full"
      aria-labelledby="progress-differences"
    >
      <h3 id="progress-differences" className="font-bold">
        Progress differences
      </h3>
      {differences.length > 0 ? (
        <>
          <p>
            Only differing lessons and review records are shown. Saved review
            order is oldest to newest.
          </p>
          <ul className="list-disc space-y-3 pl-5">
            {differences.map((entry) => (
              <li key={entry.lesson.id}>
                <strong>{entry.lesson.title}</strong>
                <p>Pending: {entry.pending}.</p>
                <p>Server: {entry.server}.</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>
          No lesson or review differences. The server revision still changed.
        </p>
      )}
      <p className="mt-3">
        Replace shared progress to keep the pending version on all devices, or
        discard the pending change to keep the server version.
      </p>
    </section>
  );
}

export function SharedApp() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [screen, setScreen] = useState<'loading' | 'login' | 'error' | 'ready'>(
    'loading',
  );
  const [initialDraft] = useState(readDraft);
  const [pending, setPending] = useState<Draft | null>(initialDraft.draft);
  const [draftStatus, setDraftStatus] = useState(initialDraft.status);
  const [busy, setBusy] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);
  const busyRef = useRef(false);
  const importGeneration = useRef(0);
  const syncTitle = useRef<HTMLHeadingElement>(null);
  const loginTitle = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState('');
  const [conflict, setConflict] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const focusedEpoch = useRef(0);
  const [password, setPassword] = useState('');
  const [importCandidate, setImportCandidate] = useState<Progress | null>(null);
  const [local] = useState(loadProgress);
  const unresolved = pending !== null || draftStatus === 'invalid';
  const blocked = busy || unresolved || connectionLost;

  useEffect(() => {
    const controller = new AbortController();
    fetchProgress(controller.signal)
      .then((remote) => {
        if (controller.signal.aborted) return;
        setSnapshot(remote);
        setScreen('ready');
        setConflict(
          initialDraft.draft !== null &&
            initialDraft.draft.revision !== remote.revision,
        );
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setScreen(
          error instanceof ApiError && error.status === 401 ? 'login' : 'error',
        );
      });
    return () => controller.abort();
  }, [initialDraft]);

  useEffect(() => {
    if (!pending) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);

  useEffect(() => {
    if (
      !busy &&
      screen === 'ready' &&
      (pending ||
        connectionLost ||
        draftStatus === 'invalid' ||
        focusedEpoch.current !== epoch)
    ) {
      // A replacement snapshot remounts LearningApp and may remove the action
      // that was focused. Keep the next step reachable without touching data.
      syncTitle.current?.focus();
      focusedEpoch.current = epoch;
    }
  }, [screen, busy, pending, connectionLost, draftStatus, epoch]);
  useEffect(() => {
    if (screen === 'login' || screen === 'error') loginTitle.current?.focus();
  }, [screen]);

  function begin() {
    if (busyRef.current) return false;
    busyRef.current = true;
    // Any new service operation invalidates an unfinished file selection.
    importGeneration.current += 1;
    setBusy(true);
    return true;
  }
  function end() {
    busyRef.current = false;
    setBusy(false);
  }
  function saveDraft(next: Draft | null) {
    setPending(next);
    setDraftStatus(storeDraft(next) ? 'ok' : 'unavailable');
  }

  function acceptRemote(remote: Snapshot, clearLesson = false) {
    setSnapshot(remote);
    setConnectionLost(false);
    setScreen('ready');
    if (clearLesson || (snapshot && snapshot.revision !== remote.revision))
      setEpoch((value) => value + 1);
    setConflict(pending !== null && pending.revision !== remote.revision);
  }
  function failed(error: unknown, fallback: string) {
    if (error instanceof ApiError && error.status === 401) {
      setSnapshot(null);
      setScreen('login');
      setMessage(
        'Session expired. Sign in again; any pending change is retained in this tab.',
      );
    } else {
      setMessage(fallback);
      setConnectionLost(true);
      if (!snapshot) setScreen('error');
    }
  }

  async function refresh(discard = false) {
    if (!begin()) return;
    setMessage('');
    try {
      const remote = await fetchProgress();
      acceptRemote(remote, discard);
      if (discard) {
        saveDraft(null);
        setConflict(false);
        setMessage('Pending change discarded. Showing server progress.');
      } else setMessage('Shared progress refreshed.');
    } catch (error) {
      failed(error, 'Could not refresh. Try again when connected.');
    } finally {
      end();
    }
  }

  const refreshOnVisible = useEffectEvent(() => {
    if (
      document.visibilityState === 'visible' &&
      screen === 'ready' &&
      !unresolved &&
      !busyRef.current
    )
      void refresh();
  });
  useEffect(() => {
    const visible = () => refreshOnVisible();
    document.addEventListener('visibilitychange', visible);
    return () => document.removeEventListener('visibilitychange', visible);
  }, []);

  async function signIn() {
    if (!begin()) return;
    setMessage('');
    const supplied = password;
    setPassword('');
    try {
      await login(supplied);
      acceptRemote(await fetchProgress(), true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 429)
        setMessage('Too many attempts. Wait a minute before trying again.');
      else if (error instanceof ApiError && error.status === 401)
        setMessage('Incorrect password.');
      else
        setMessage(
          'Could not sign in. Check your private connection and try again.',
        );
    } finally {
      end();
    }
  }

  async function signOut() {
    if (unresolved || !begin()) return;
    try {
      await logout();
      setSnapshot(null);
      setScreen('login');
      setImportCandidate(null);
      setMessage('Signed out.');
    } catch (error) {
      failed(error, 'Could not sign out. Try again when connected.');
    } finally {
      end();
    }
  }

  async function save(next: Draft, clearLessonOnSuccess = false) {
    if (!begin()) return;
    saveDraft(next);
    setMessage('');
    try {
      const result = await putProgress(next);
      setSnapshot(result.snapshot);
      setConnectionLost(false);
      if (result.kind === 'conflict') {
        setConflict(true);
        setEpoch((value) => value + 1);
        setMessage(
          'Server revision changed. Your pending change was not confirmed. Review both versions before choosing.',
        );
      } else {
        saveDraft(null);
        setConflict(false);
        if (clearLessonOnSuccess) setEpoch((value) => value + 1);
        setMessage('Saved to your private server.');
      }
    } catch (error) {
      failed(
        error,
        'Not saved. Your pending change is retained in this tab. Try again when connected.',
      );
    } finally {
      end();
    }
  }

  function updateProgress(next: Progress, reset = false) {
    if (
      !snapshot ||
      blocked ||
      busyRef.current ||
      (!reset && equalProgress(next, snapshot.progress))
    )
      return;
    void save({ revision: snapshot.revision, progress: next });
  }

  async function readImport(file: File | undefined) {
    const generation = ++importGeneration.current;
    if (!file || blocked) return;
    setImportCandidate(null);
    if (file.size > 16 * 1024) {
      setMessage('Progress file is too large.');
      return;
    }
    try {
      const progress = parseProgress(await file.text());
      if (importGeneration.current !== generation) return;
      if (!progress) {
        setMessage('Invalid or unsupported Rún progress file.');
        return;
      }
      setImportCandidate(progress);
      setMessage('');
    } catch {
      if (importGeneration.current === generation)
        setMessage('Could not read the progress file.');
    }
  }

  if (screen !== 'ready' || !snapshot)
    return (
      <main className="mx-auto max-w-lg px-5 py-12">
        <section
          className="path-card shared-login"
          aria-labelledby="shared-login-title"
        >
          <p className="eyebrow">Rún · Shared progress</p>
          <h1 id="shared-login-title" ref={loginTitle} tabIndex={-1}>
            {screen === 'login'
              ? 'Sign in'
              : screen === 'error'
                ? 'Connection unavailable'
                : 'Connecting…'}
          </h1>
          <p role="status" aria-live="polite">
            {message ||
              (screen === 'error'
                ? 'The private server is not reachable.'
                : '')}
          </p>
          {screen === 'login' ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void signIn();
              }}
            >
              <label htmlFor="owner-password">Owner password</label>
              <input
                id="owner-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="submit"
                className="primary-button"
                disabled={busy || !password}
              >
                Sign in
              </button>
            </form>
          ) : screen === 'error' ? (
            <button
              className="secondary-button"
              type="button"
              disabled={busy}
              onClick={() => void refresh()}
            >
              Retry connection
            </button>
          ) : null}
          {pending && (
            <p>
              There is an unsaved change in this tab. It is not sent until you
              choose to retry.
            </p>
          )}
        </section>
      </main>
    );

  const controls = (
    <section className="path-card shared-controls" aria-labelledby="sync-title">
      <h2 id="sync-title" ref={syncTitle} tabIndex={-1}>
        Shared progress
      </h2>
      <p className="storage-message" role="status" aria-live="polite">
        {busy
          ? 'Working…'
          : message ||
            (pending
              ? 'Unsaved change. Resolve it before continuing.'
              : 'Saved on your private server.')}
      </p>
      {draftStatus === 'unavailable' && (
        <p role="alert">
          {pending
            ? 'This tab cannot store the pending change. Keep it open until the save succeeds.'
            : 'Tab recovery storage is unavailable. Unsaved changes may be lost if the tab closes.'}
        </p>
      )}
      {draftStatus === 'invalid' && (
        <p role="alert">
          The pending change could not be read. Discard it explicitly before
          continuing.
        </p>
      )}
      {pending && (
        <div className="sync-conflict">
          <p>Pending: {describe(pending.progress)}.</p>
          <p>
            Server: {describe(snapshot.progress)} (revision {snapshot.revision}
            ).
          </p>
          {conflict && (
            <ProgressDifferences
              pending={pending.progress}
              server={snapshot.progress}
            />
          )}
          {conflict ? (
            <button
              className="secondary-button"
              type="button"
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    'Replace the current shared progress with the pending change on all devices?',
                  )
                )
                  void save(
                    { revision: snapshot.revision, progress: pending.progress },
                    true,
                  );
              }}
            >
              Replace shared progress
            </button>
          ) : (
            <button
              className="secondary-button"
              type="button"
              disabled={busy}
              onClick={() => void save(pending, true)}
            >
              Retry save
            </button>
          )}
          <button
            className="secondary-button"
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  'Discard the pending change and load the server progress?',
                )
              )
                void refresh(true);
            }}
          >
            Discard pending change
          </button>
        </div>
      )}
      {draftStatus === 'invalid' && (
        <button
          className="secondary-button"
          type="button"
          disabled={busy}
          onClick={() => {
            if (window.confirm('Discard the unreadable pending change?'))
              void refresh(true);
          }}
        >
          Discard unreadable change
        </button>
      )}
      <div className="sync-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={busy || unresolved}
          onClick={() => void refresh()}
        >
          Refresh progress
        </button>
        <button
          type="button"
          className="secondary-button"
          disabled={busy || unresolved}
          onClick={() => void signOut()}
        >
          Sign out
        </button>
      </div>
      <details>
        <summary>Import existing progress</summary>
        <p>
          Import replaces the shared progress only after confirmation. It does
          not erase the exported file or this browser’s local preview.
        </p>
        {local.status === 'ok' && local.progress.practiced.length > 0 && (
          <button
            type="button"
            disabled={blocked}
            className="secondary-button"
            onClick={() => {
              importGeneration.current += 1;
              setImportCandidate(local.progress);
            }}
          >
            Select this browser’s local progress
          </button>
        )}
        <label htmlFor="progress-file">
          Choose an exported Rún progress file
        </label>
        <input
          id="progress-file"
          type="file"
          accept=".json,application/json"
          disabled={blocked}
          onChange={(event) => {
            void readImport(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        {importCandidate && (
          <div className="sync-conflict">
            <p>Selected: {describe(importCandidate)}.</p>
            <p>Server: {describe(snapshot.progress)}.</p>
            <button
              type="button"
              className="secondary-button"
              disabled={blocked}
              onClick={() => {
                if (
                  !window.confirm(
                    'Import the selected progress and replace shared progress on all devices?',
                  )
                )
                  return;
                const next = importCandidate;
                setImportCandidate(null);
                void save(
                  { revision: snapshot.revision, progress: next },
                  true,
                );
              }}
            >
              Import selected progress
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                importGeneration.current += 1;
                setImportCandidate(null);
              }}
            >
              Cancel import
            </button>
          </div>
        )}
      </details>
    </section>
  );

  return (
    <LearningApp
      key={epoch}
      progress={snapshot.progress}
      updateProgress={updateProgress}
      storageMessage={
        pending
          ? 'Learning paused until the pending change is resolved.'
          : connectionLost
            ? 'Learning paused until the private connection returns.'
            : 'Progress is shared across devices.'
      }
      shared
      blocked={blocked}
      controls={controls}
    />
  );
}
