import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

export type Resource<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export const apiUrl = (path: string) => `${API_BASE}${path}`;

export const SLOW_RESPONSE_MS = 4000;
export const WAKE_RETRY_DELAYS_MS = [2000, 4000, 8000, 15_000, 15_000, 15_000] as const;

const WAKING_STATUSES = new Set([502, 503, 504]);

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly retryAfterS: number | null = null,
  ) {
    super(message);
  }

  get waking(): boolean {
    return this.status === null || WAKING_STATUSES.has(this.status);
  }
}

export function retryAfterSeconds(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const text = value.trim();
  if (/^\d+$/.test(text)) return Number(text);
  const date = Date.parse(text);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - now) / 1000));
}

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), { headers: { accept: "application/json" }, ...(signal ? { signal } : {}) });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(`${path} did not answer`, null);
  }
  if (!res.ok) throw new ApiError(`${path} answered ${res.status}`, res.status, retryAfterSeconds(res.headers.get("retry-after")));
  return (await res.json()) as T;
}

const waiting = new Set<symbol>();
const listeners = new Set<() => void>();
const sleepers = new Set<() => void>();

function setWaiting(id: symbol, on: boolean) {
  if (waiting.has(id) === on) return;
  if (on) waiting.add(id);
  else waiting.delete(id);
  for (const listener of listeners) listener();
}

export function useServerWaking(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => waiting.size > 0,
  );
}

export function retryNow() {
  for (const wake of [...sleepers]) wake();
}

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      sleepers.delete(done);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    sleepers.add(done);
    signal.addEventListener("abort", done);
  });
}

async function getWhileWaking<T>(path: string, id: symbol, signal: AbortSignal): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await getJson<T>(path, signal);
    } catch (error) {
      const delay = WAKE_RETRY_DELAYS_MS[attempt];
      if (signal.aborted || !(error instanceof ApiError) || !error.waking || delay === undefined) throw error;
      setWaiting(id, true);
      await pause(Math.min(delay, (error.retryAfterS ?? Infinity) * 1000), signal);
    }
  }
}

export function useResource<T>(path: string): [Resource<T>, () => void] {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; resource: Resource<T> }>({ key: "", resource: { status: "loading" } });
  const key = `${path}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    const id = Symbol(key);
    const slow = setTimeout(() => setWaiting(id, true), SLOW_RESPONSE_MS);
    const settle = () => {
      clearTimeout(slow);
      setWaiting(id, false);
    };
    getWhileWaking<T>(path, id, controller.signal).then(
      (data) => {
        settle();
        setState({ key, resource: { status: "ready", data } });
      },
      () => {
        settle();
        if (!controller.signal.aborted) setState({ key, resource: { status: "error" } });
      },
    );
    return () => {
      controller.abort();
      settle();
    };
  }, [path, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return [state.key === key ? state.resource : { status: "loading" }, retry];
}
