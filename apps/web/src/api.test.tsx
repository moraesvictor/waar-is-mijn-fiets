import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiUrl, retryAfterSeconds, useResource } from "./api.ts";
import { App } from "./App.tsx";
import { routes } from "./test/api.ts";

function Probe({ path }: { path: string }) {
  const [resource, retry] = useResource<{ ok: boolean }>(path);
  return (
    <div>
      <p>{resource.status}</p>
      <button type="button" onClick={retry}>
        again
      </button>
    </div>
  );
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

function stubSequence(...answers: (() => Promise<Response>)[]) {
  const fetch = vi.fn(async () => (answers.length > 1 ? answers.shift() : answers[0])?.() ?? json({ ok: true }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

const waking = () => screen.queryByText(/waking up|wordt wakker/);
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("api", () => {
  it("uses the same origin when no base url is set", () => {
    expect(apiUrl("/api/summary")).toBe("/api/summary");
  });

  it("reads Retry-After in seconds or as a date", () => {
    expect(retryAfterSeconds("60")).toBe(60);
    expect(retryAfterSeconds(new Date(30_000).toUTCString(), 0)).toBe(30);
    expect(retryAfterSeconds(null)).toBeNull();
  });

  it("treats 502, 503, 504 and no answer as the server waking up", () => {
    expect(new ApiError("x", 503).waking).toBe(true);
    expect(new ApiError("x", null).waking).toBe(true);
    expect(new ApiError("x", 500).waking).toBe(false);
    expect(new ApiError("x", 404).waking).toBe(false);
  });
});

function stubWaking(unavailable: number) {
  let left = unavailable;
  const fetch = vi.fn(async (url: string) => {
    if (left > 0) {
      left -= 1;
      return json({ error: "unavailable" }, 503, { "retry-after": "60" });
    }
    return json(routes[url] ?? { ok: true });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

describe("useResource while the server wakes up", () => {
  it("retries a 503 on its own and shows the waking message meanwhile", async () => {
    const fetch = stubWaking(1);
    visit("/en/about");
    await advance(0);
    expect(waking()?.textContent).toBe("The server is waking up after a quiet spell. This can take up to a minute; we keep trying on our own.");
    await advance(2000);
    expect(waking()).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the message in Dutch and retries right away on Try now", async () => {
    const fetch = stubWaking(1);
    visit("/nl/about");
    await advance(0);
    expect(waking()?.textContent).toContain("De server wordt wakker");
    fireEvent.click(screen.getByRole("button", { name: "Nu proberen" }));
    await advance(0);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(waking()).toBeNull();
  });

  it("shows the message when the first answer is slow", async () => {
    vi.stubGlobal("fetch", vi.fn((url: string) => new Promise<Response>((resolve) => setTimeout(() => resolve(json(routes[url] ?? { ok: true })), 10_000))));
    render(<Probe path="/api/slow" />);
    visit("/en/about");
    await advance(3999);
    expect(waking()).toBeNull();
    await advance(1);
    expect(waking()).not.toBeNull();
    await advance(6000);
    expect(waking()).toBeNull();
    expect(screen.getByText("ready")).toBeTruthy();
  });

  it("retries when the server does not answer and gives up after about a minute", async () => {
    const fetch = stubSequence(async () => Promise.reject(new TypeError("Failed to fetch")));
    render(<Probe path="/api/down" />);
    await advance(60_000);
    expect(screen.getByText("error")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(7);
  });

  it("does not retry other errors", async () => {
    const fetch = stubSequence(async () => json({ error: "internal" }, 500));
    render(<Probe path="/api/broken" />);
    await advance(0);
    expect(screen.getByText("error")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

