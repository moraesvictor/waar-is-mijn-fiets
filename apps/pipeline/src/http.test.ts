import { getDefaultResultOrder } from "node:dns";
import { getDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONNECT_ATTEMPT_TIMEOUT_MS, HttpError, describeError, fetchWithRetry, isNetworkError, parseRetryAfter, preferIpv4 } from "./http.ts";

const TARGET = "https://dataderden.cbs.nl/feed";
const noSleep = () => Promise.resolve();
const quiet = () => {};

function connectFailure(): TypeError {
  const timeout = Object.assign(new Error("connect ETIMEDOUT 87.213.43.212:443"), { code: "ETIMEDOUT", address: "87.213.43.212", port: 443 });
  const unreachable = Object.assign(new Error("connect ENETUNREACH 2001:67c:14b0:1817::212:443"), { code: "ENETUNREACH", address: "2001:67c:14b0:1817::212", port: 443 });
  return new TypeError("fetch failed", { cause: new AggregateError([timeout, unreachable]) });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("fetchWithRetry", () => {
  it("retries network errors and server errors, then succeeds", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(connectFailure())
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("ok"));
    const sleep = vi.fn(noSleep);
    const log = vi.fn();
    const response = await fetchWithRetry(TARGET, { fetchImpl, sleep, log, random: () => 1, baseDelayMs: 100 });
    expect(await response.text()).toBe("ok");
    expect(sleep.mock.calls).toEqual([[100], [200]]);
    expect(log.mock.calls[0]?.[0]).toBe(
      "dataderden.cbs.nl: attempt 1 of 6 failed (fetch failed (ETIMEDOUT 87.213.43.212:443, ENETUNREACH 2001:67c:14b0:1817::212:443)), retrying in 0.1 s",
    );
    expect(log.mock.calls[1]?.[0]).toBe("dataderden.cbs.nl: attempt 2 of 6 failed (HTTP 503), retrying in 0.2 s");
  });

  it("uses exponential backoff with jitter capped at the maximum delay", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(connectFailure());
    const sleep = vi.fn(noSleep);
    await expect(fetchWithRetry(TARGET, { fetchImpl, sleep, log: quiet, random: () => 0 })).rejects.toThrow();
    expect(sleep.mock.calls.flat()).toEqual([1000, 2000, 4000, 8000, 15000]);
  });

  it("gives up after the last attempt naming the host and the last cause", async () => {
    const failure = connectFailure();
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(failure);
    const error = await fetchWithRetry(TARGET, { fetchImpl, sleep: noSleep, log: quiet, attempts: 3 }).catch((caught: unknown) => caught);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(
      "Giving up on dataderden.cbs.nl after 3 attempts: fetch failed (ETIMEDOUT 87.213.43.212:443, ENETUNREACH 2001:67c:14b0:1817::212:443)",
    );
    expect((error as Error).cause).toBe(failure);
  });

  it("gives up on repeated 429 responses", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(new Response("", { status: 429 })));
    await expect(fetchWithRetry(TARGET, { fetchImpl, sleep: noSleep, log: quiet, attempts: 2 })).rejects.toThrow("after 2 attempts: HTTP 429");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("does not retry a 404", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 404 }));
    const sleep = vi.fn(noSleep);
    await expect(fetchWithRetry(TARGET, { fetchImpl, sleep, log: quiet })).rejects.toBeInstanceOf(HttpError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("does not retry errors that are not network errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new SyntaxError("bad"));
    await expect(fetchWithRetry(TARGET, { fetchImpl, sleep: noSleep, log: quiet })).rejects.toThrow("bad");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("honours Retry-After before trying again", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "7" } }))
      .mockResolvedValueOnce(new Response("ok"));
    const pending = fetchWithRetry(TARGET, { fetchImpl, log: quiet });
    await vi.advanceTimersByTimeAsync(6999);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(await (await pending).text()).toBe("ok");
  });
});

describe("parseRetryAfter", () => {
  it("reads seconds and HTTP dates", () => {
    const now = Date.parse("2026-12-21T14:00:00Z");
    expect(parseRetryAfter("3", now)).toBe(3000);
    expect(parseRetryAfter("Mon, 21 Dec 2026 14:00:05 GMT", now)).toBe(5000);
    expect(parseRetryAfter("soon", now)).toBeNull();
    expect(parseRetryAfter(null, now)).toBeNull();
  });
});

describe("network errors", () => {
  it("recognises the codes seen on runners", () => {
    expect(isNetworkError(connectFailure())).toBe(true);
    expect(isNetworkError(Object.assign(new Error("getaddrinfo EAI_AGAIN"), { code: "EAI_AGAIN" }))).toBe(true);
    expect(isNetworkError(Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }))).toBe(true);
    expect(isNetworkError(new Error("other"))).toBe(false);
  });

  it("describes plain errors by message", () => {
    expect(describeError(new Error("boom"))).toBe("boom");
  });
});

describe("preferIpv4", () => {
  it("orders IPv4 first and gives each connect attempt more time", () => {
    preferIpv4();
    expect(getDefaultResultOrder()).toBe("ipv4first");
    expect(getDefaultAutoSelectFamilyAttemptTimeout()).toBe(CONNECT_ATTEMPT_TIMEOUT_MS);
  });
});
