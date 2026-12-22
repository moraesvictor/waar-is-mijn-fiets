import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, getJson, useResource } from "./api.ts";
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

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function stubSlow(ms: number) {
  const fetch = vi.fn((url: string) => new Promise<Response>((resolve) => setTimeout(() => resolve(json(routes[url] ?? { ok: true })), ms)));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("getJson", () => {
  it("reads a static data file from the same origin", async () => {
    const fetch = vi.fn(async () => json({ ok: true }));
    vi.stubGlobal("fetch", fetch);
    await expect(getJson("/data/summary.json")).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith("/data/summary.json", { headers: { accept: "application/json" } });
  });

  it("fails on an error status, on no answer and on a page that is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("missing", { status: 404 })));
    await expect(getJson("/data/x.json")).rejects.toMatchObject({ status: 404 });
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(getJson("/data/x.json")).rejects.toMatchObject({ status: null });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } })));
    await expect(getJson("/data/x.json")).rejects.toBeInstanceOf(ApiError);
  });

  it("asks again past the browser cache when a page was cached in place of the data", async () => {
    const page = new Response("<!doctype html>", { status: 200, headers: { "content-type": "text/html" } });
    const fetch = vi.fn().mockResolvedValueOnce(page).mockResolvedValueOnce(json({ ok: true }));
    vi.stubGlobal("fetch", fetch);
    await expect(getJson("/data/x.json")).resolves.toEqual({ ok: true });
    expect(fetch).toHaveBeenLastCalledWith("/data/x.json", { headers: { accept: "application/json" }, cache: "reload" });
  });
});

describe("useResource", () => {
  it("shows the error and loads again on retry", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response("boom", { status: 500 })).mockResolvedValueOnce(json({ ok: true }));
    vi.stubGlobal("fetch", fetch);
    render(<Probe path="/data/summary.json" />);
    await advance(0);
    expect(screen.getByText("error")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "again" }));
    await advance(0);
    expect(screen.getByText("ready")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not retry on its own", async () => {
    const fetch = vi.fn(async () => Promise.reject(new TypeError("Failed to fetch")));
    vi.stubGlobal("fetch", fetch);
    render(<Probe path="/data/summary.json" />);
    await advance(60_000);
    expect(screen.getByText("error")).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("loading bar", () => {
  const bar = () => screen.queryByRole("progressbar");

  it("does not flash when the data comes quickly", async () => {
    stubSlow(200);
    visit("/en/about");
    await advance(299);
    expect(bar()).toBeNull();
    await advance(1);
    expect(bar()).toBeNull();
  });

  it("shows after 300 ms with a label and no value, then goes away", async () => {
    stubSlow(2000);
    visit("/en/about");
    await advance(299);
    expect(bar()).toBeNull();
    await advance(1);
    expect(bar()?.getAttribute("aria-label")).toBe("Loading data");
    expect(bar()?.hasAttribute("aria-valuenow")).toBe(false);
    await advance(1700);
    expect(bar()).toBeNull();
  });

  it("has a Dutch label", async () => {
    stubSlow(2000);
    visit("/nl/about");
    await advance(300);
    expect(bar()?.getAttribute("aria-label")).toBe("Gegevens laden");
  });
});
