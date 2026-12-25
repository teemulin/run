import { validateProgress } from '../../shared/progress-model';
import type { Progress } from './progress';

export type Snapshot = { revision: number; progress: Progress };
export type Draft = Snapshot;

export function parseSnapshot(value: unknown): Snapshot | null {
  if (
    !value ||
    typeof value !== 'object' ||
    !('revision' in value) ||
    !('progress' in value)
  )
    return null;
  const revision = value.revision;
  const progress = validateProgress(value.progress);
  return typeof revision === 'number' &&
    Number.isSafeInteger(revision) &&
    revision >= 0 &&
    progress
    ? { revision, progress }
    : null;
}

export function equalProgress(left: Progress, right: Progress): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

const DRAFT_KEY = 'run:shared-pending';
type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Access = () => DraftStorage;

export function readDraft(getStorage: Access = () => window.sessionStorage): {
  draft: Draft | null;
  status: 'ok' | 'invalid' | 'unavailable';
} {
  try {
    const raw = getStorage().getItem(DRAFT_KEY);
    if (raw === null) return { draft: null, status: 'ok' };
    const draft = parseSnapshot(JSON.parse(raw));
    return { draft, status: draft ? 'ok' : 'invalid' };
  } catch (error) {
    return {
      draft: null,
      status: error instanceof SyntaxError ? 'invalid' : 'unavailable',
    };
  }
}

export function storeDraft(
  draft: Draft | null,
  getStorage: Access = () => window.sessionStorage,
): boolean {
  try {
    if (draft) getStorage().setItem(DRAFT_KEY, JSON.stringify(draft));
    else getStorage().removeItem(DRAFT_KEY);
    return true;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super('Shared service request failed');
  }
}

async function request(
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<Response> {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: {
      'X-Run-Request': '1',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(8000)])
      : AbortSignal.timeout(8000),
  });
  return response;
}

async function snapshotResponse(response: Response): Promise<Snapshot> {
  const value = parseSnapshot((await response.json()) as unknown);
  if (!value) throw new Error('Invalid shared progress response');
  return value;
}

export async function fetchProgress(signal?: AbortSignal): Promise<Snapshot> {
  const res = await request('/api/progress', 'GET', undefined, signal);
  if (!res.ok) throw new ApiError(res.status);
  return snapshotResponse(res);
}

export async function login(password: string): Promise<void> {
  const res = await request('/api/login', 'POST', { password });
  if (!res.ok) throw new ApiError(res.status);
}

export async function logout(): Promise<void> {
  const res = await request('/api/logout', 'POST');
  if (!res.ok && res.status !== 401) throw new ApiError(res.status);
}

export async function putProgress(
  draft: Draft,
): Promise<{ kind: 'saved' | 'conflict'; snapshot: Snapshot }> {
  const res = await request('/api/progress', 'PUT', draft);
  if (!res.ok && res.status !== 409) throw new ApiError(res.status);
  const saved = await snapshotResponse(res);
  if (
    res.ok &&
    (saved.revision !== draft.revision + 1 ||
      !equalProgress(saved.progress, draft.progress))
  )
    throw new Error('Invalid shared save confirmation');
  return { kind: res.status === 409 ? 'conflict' : 'saved', snapshot: saved };
}
