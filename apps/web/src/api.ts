import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

export type Resource<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

const isJson = (res: Response) => (res.headers.get("content-type") ?? "").includes("json");

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const init: RequestInit = { headers: { accept: "application/json" }, ...(signal ? { signal } : {}) };
  let res: Response;
  try {
    res = await fetch(path, init);
    if (res.ok && !isJson(res)) res = await fetch(path, { ...init, cache: "reload" });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(`${path} did not answer`, null);
  }
  if (!res.ok) throw new ApiError(`${path} answered ${res.status}`, res.status);
  if (!isJson(res)) throw new ApiError(`${path} is not JSON`, res.status);
  return (await res.json()) as T;
}

const pending = new Set<symbol>();
const listeners = new Set<() => void>();

function setPending(id: symbol, on: boolean) {
  if (pending.has(id) === on) return;
  if (on) pending.add(id);
  else pending.delete(id);
  for (const listener of listeners) listener();
}

export function useLoading(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pending.size > 0,
  );
}

export function useResource<T>(path: string): [Resource<T>, () => void] {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; resource: Resource<T> }>({ key: "", resource: { status: "loading" } });
  const key = `${path}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    const id = Symbol(key);
    setPending(id, true);
    getJson<T>(path, controller.signal).then(
      (data) => {
        setPending(id, false);
        setState({ key, resource: { status: "ready", data } });
      },
      () => {
        setPending(id, false);
        if (!controller.signal.aborted) setState({ key, resource: { status: "error" } });
      },
    );
    return () => {
      controller.abort();
      setPending(id, false);
    };
  }, [path, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return [state.key === key ? state.resource : { status: "loading" }, retry];
}
