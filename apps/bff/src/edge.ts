import type { Context, MiddlewareHandler } from "hono";

const CORS_METHODS = ["GET", "HEAD"];
const EXPOSED_HEADERS = "ETag, Retry-After";
const ALLOWED_REQUEST_HEADERS = new Set(["if-none-match"]);
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MINUTE_MS = 60_000;

export type OriginPolicy = (origin: string) => boolean;

export function readOrigins(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter((origin) => origin.length > 0);
}

export function originPolicy(origins: readonly string[], { allowLocalhost = false } = {}): OriginPolicy {
  const allowed = new Set(origins);
  return (origin) => allowed.has(origin) || (allowLocalhost && LOCAL_ORIGIN.test(origin));
}

const withOrigin = (vary: string | null) => {
  const items = (vary ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return items.some((item) => item.toLowerCase() === "origin") ? items.join(", ") : [...items, "Origin"].join(", ");
};

export function cors(isAllowed: OriginPolicy): MiddlewareHandler {
  return async (c, next) => {
    const origin = c.req.header("origin");
    const allowed = origin !== undefined && isAllowed(origin);
    const requestedMethod = c.req.header("access-control-request-method");

    if (c.req.method === "OPTIONS" && requestedMethod !== undefined) {
      const requestedHeaders = (c.req.header("access-control-request-headers") ?? "")
        .split(",")
        .map((header) => header.trim().toLowerCase())
        .filter(Boolean);
      const accepted = allowed && CORS_METHODS.includes(requestedMethod.toUpperCase()) && requestedHeaders.every((header) => ALLOWED_REQUEST_HEADERS.has(header));
      const res = c.body(null, 204);
      res.headers.set("Vary", "Origin, Access-Control-Request-Method, Access-Control-Request-Headers");
      if (accepted && origin) {
        res.headers.set("Access-Control-Allow-Origin", origin);
        res.headers.set("Access-Control-Allow-Methods", CORS_METHODS.join(", "));
        if (requestedHeaders.length > 0) res.headers.set("Access-Control-Allow-Headers", requestedHeaders.join(", "));
        res.headers.set("Access-Control-Max-Age", "86400");
      }
      return res;
    }

    await next();
    c.res.headers.set("Vary", withOrigin(c.res.headers.get("Vary")));
    if (allowed && origin) {
      c.res.headers.set("Access-Control-Allow-Origin", origin);
      c.res.headers.set("Access-Control-Expose-Headers", EXPOSED_HEADERS);
    }
  };
}

export function trustedProxies(value: string | undefined): number {
  const proxies = Number(value ?? 0);
  return Number.isInteger(proxies) && proxies > 0 ? proxies : 0;
}

export function createClientIp(proxies: number, fromConnection: (c: Context) => string | undefined) {
  return (c: Context): string | undefined => {
    if (proxies === 0) return fromConnection(c);
    const chain = (c.req.header("x-forwarded-for") ?? "")
      .split(",")
      .map((ip) => ip.trim())
      .filter(Boolean);
    return chain[chain.length - proxies] ?? fromConnection(c);
  };
}

export type RateDecision = { allowed: true } | { allowed: false; retryAfterS: number };

export function createRateLimiter({ perMinute, now = Date.now, maxClients = 10_000 }: { perMinute: number; now?: () => number; maxClients?: number }) {
  const windows = new Map<string, { start: number; used: number }>();
  return (client: string): RateDecision => {
    const t = now();
    let window = windows.get(client);
    if (!window || t - window.start >= MINUTE_MS) {
      if (!window && windows.size >= maxClients) {
        for (const [key, old] of windows) if (t - old.start >= MINUTE_MS) windows.delete(key);
        if (windows.size >= maxClients) return { allowed: true };
      }
      window = { start: t, used: 0 };
      windows.set(client, window);
    }
    window.used += 1;
    return window.used <= perMinute ? { allowed: true } : { allowed: false, retryAfterS: Math.max(1, Math.ceil((window.start + MINUTE_MS - t) / 1000)) };
  };
}
