import { Hono, type Context } from "hono";
import { describe, expect, it } from "vitest";
import { createClientIp, createRateLimiter, originPolicy, readOrigins, trustedProxies } from "./edge.ts";

describe("origins", () => {
  it("reads a comma separated list without trailing slashes", () => {
    expect(readOrigins(" https://a.workers.dev/, https://b.example ,")).toEqual(["https://a.workers.dev", "https://b.example"]);
    expect(readOrigins(undefined)).toEqual([]);
  });

  it("allows the listed origins and localhost only in dev", () => {
    const production = originPolicy(["https://a.workers.dev"]);
    const dev = originPolicy(["https://a.workers.dev"], { allowLocalhost: true });
    expect(production("https://a.workers.dev")).toBe(true);
    expect(production("http://localhost:5182")).toBe(false);
    expect(dev("http://localhost:5182")).toBe(true);
    expect(dev("http://127.0.0.1:4173")).toBe(true);
    expect(dev("http://localhost.evil.test")).toBe(false);
    expect(dev("https://b.workers.dev")).toBe(false);
  });
});

describe("client address", () => {
  const ipFor = async (proxies: number, forwarded?: string) => {
    const app = new Hono();
    const clientIp = createClientIp(proxies, () => "10.0.0.1");
    app.get("/", (c: Context) => c.text(clientIp(c) ?? ""));
    return (await app.request("/", { headers: forwarded ? { "x-forwarded-for": forwarded } : {} })).text();
  };

  it("uses the connection unless proxies are trusted", async () => {
    expect(await ipFor(0, "198.51.100.1")).toBe("10.0.0.1");
    expect(await ipFor(1, "6.6.6.6, 198.51.100.1")).toBe("198.51.100.1");
    expect(await ipFor(2, "6.6.6.6, 198.51.100.1, 172.16.0.9")).toBe("198.51.100.1");
    expect(await ipFor(1)).toBe("10.0.0.1");
  });

  it("only trusts a positive integer", () => {
    expect(trustedProxies("1")).toBe(1);
    expect(trustedProxies("yes")).toBe(0);
    expect(trustedProxies(undefined)).toBe(0);
  });
});

describe("rate limiter", () => {
  it("limits each client per minute", () => {
    let now = 0;
    const limit = createRateLimiter({ perMinute: 2, now: () => now });
    expect(limit("a")).toEqual({ allowed: true });
    expect(limit("a")).toEqual({ allowed: true });
    now = 15_000;
    expect(limit("a")).toEqual({ allowed: false, retryAfterS: 45 });
    expect(limit("b")).toEqual({ allowed: true });
    now = 60_000;
    expect(limit("a")).toEqual({ allowed: true });
  });
});
