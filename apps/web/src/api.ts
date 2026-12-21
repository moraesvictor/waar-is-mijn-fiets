import { useCallback, useEffect, useState } from "react";

export type Resource<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { headers: { accept: "application/json" }, ...(signal ? { signal } : {}) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return (await res.json()) as T;
}

export function useResource<T>(url: string): [Resource<T>, () => void] {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; resource: Resource<T> }>({ key: "", resource: { status: "loading" } });
  const key = `${url}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    getJson<T>(url, controller.signal).then(
      (data) => setState({ key, resource: { status: "ready", data } }),
      () => {
        if (!controller.signal.aborted) setState({ key, resource: { status: "error" } });
      },
    );
    return () => controller.abort();
  }, [url, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return [state.key === key ? state.resource : { status: "loading" }, retry];
}
