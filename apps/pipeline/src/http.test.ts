import { describe, expect, it, vi } from "vitest";
import { HttpError, fetchWithRetry } from "./http.ts";

const noSleep = () => Promise.resolve();

describe("fetchWithRetry", () => {
  it("retries server errors with exponential backoff", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(new Response("ok"));
    const sleep = vi.fn(noSleep);
    const response = await fetchWithRetry("https://example.test", { fetchImpl, sleep, baseDelayMs: 100 });
    expect(await response.text()).toBe("ok");
    expect(sleep.mock.calls).toEqual([[100], [200]]);
  });

  it("does not retry client errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 404 }));
    await expect(fetchWithRetry("https://example.test", { fetchImpl, sleep: noSleep })).rejects.toBeInstanceOf(HttpError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("gives up after the last attempt", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 429 }));
    await expect(fetchWithRetry("https://example.test", { fetchImpl, sleep: noSleep, attempts: 3 })).rejects.toThrow("HTTP 429");
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });
});
