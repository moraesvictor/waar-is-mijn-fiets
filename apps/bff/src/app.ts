import { isAmsterdamNeighbourhoodCode, type ErrorResponse } from "@fiets/core";
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { compress } from "hono/compress";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { CACHE_DATA, etagFor, etagForEncoding, matchingEtag, NO_STORE, VARY } from "./cache.ts";
import type { Data } from "./data.ts";
import { cors, type OriginPolicy, type RateDecision } from "./edge.ts";

export interface DataSource {
  current: () => Data | null;
}

export const RETRY_WITHOUT_DATA_S = 60;

export const API_INDEX = {
  name: "Waar Is Mijn Fiets? open data API",
  description: "Registered bike and moped thefts per Amsterdam neighbourhood, by month, from CBS / Politie table 47022NED.",
  licence: "CC BY 4.0, credit CBS / Politie",
  source: "https://dataderden.cbs.nl/ODataFeed/odata/47022NED",
  site: "https://github.com/moraesvictor/waar-is-mijn-fiets",
  docs: "https://github.com/moraesvictor/waar-is-mijn-fiets#open-data-api",
  note: "Hosted on a free plan: the first request after a quiet spell can take up to a minute while the server wakes up.",
  routes: [
    { method: "GET", path: "/api/summary", description: "City total of the last 12 months against the previous 12, periods, source and table modified date.", example: "/api/summary" },
    { method: "GET", path: "/api/neighbourhoods", description: "Every neighbourhood with district, residents, thefts in the last and previous 12 months, change and rate per 1,000 residents.", example: "/api/neighbourhoods" },
    { method: "GET", path: "/api/neighbourhoods/:code/series", description: "Monthly thefts of one neighbourhood since 2012.", example: "/api/neighbourhoods/BU0363AA01/series" },
    { method: "GET", path: "/api/map", description: "Neighbourhood boundaries as TopoJSON.", example: "/api/map" },
    { method: "GET", path: "/healthz", description: "Data version once the data is loaded, 503 before that.", example: "/healthz" },
  ],
} as const;

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export interface AppOptions {
  onError?: (error: unknown, c: Context) => void;
  allowOrigin?: OriginPolicy;
  clientIp?: (c: Context) => string | undefined;
  rateLimit?: (client: string) => RateDecision;
}

const fail = (c: Context, status: ContentfulStatusCode, error: string, message: string, headers: Record<string, string> = {}) =>
  c.json<ErrorResponse>({ error, message }, status, headers);

export function createApp(source: DataSource | Data, { onError = () => undefined, allowOrigin = () => false, clientIp, rateLimit }: AppOptions = {}) {
  const data: DataSource = "current" in source ? source : { current: () => source };
  const app = new Hono<{ Variables: { data: Data } }>();

  const finalHeaders: MiddlewareHandler = async (c, next) => {
    await next();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) c.res.headers.set(name, value);
    if (c.res.status >= 400) {
      c.res.headers.delete("ETag");
      c.res.headers.set("Cache-Control", NO_STORE);
      return;
    }
    if (!c.res.headers.has("Cache-Control")) c.res.headers.set("Cache-Control", NO_STORE);
    const etag = etagForEncoding(c.res.headers.get("ETag"), c.res.headers.get("Content-Encoding"));
    if (etag) c.res.headers.set("ETag", etag);
  };

  const requireData: MiddlewareHandler<{ Variables: { data: Data } }> = async (c, next) => {
    const client = rateLimit && clientIp?.(c);
    if (rateLimit && client) {
      const decision = rateLimit(client);
      if (!decision.allowed) return fail(c, 429, "too_many_requests", "Too many requests. Try again in a minute.", { "Retry-After": String(decision.retryAfterS) });
    }
    const current = data.current();
    if (!current) return fail(c, 503, "unavailable", "The data is not loaded yet. Try again later.", { "Retry-After": String(RETRY_WITHOUT_DATA_S) });
    c.set("data", current);
    return next();
  };

  const notModified = (c: Context<{ Variables: { data: Data } }>) => {
    const etag = etagFor(c.get("data").version, c.req.path);
    c.header("Cache-Control", CACHE_DATA);
    c.header("Vary", VARY);
    const matched = matchingEtag(c.req.header("if-none-match"), etag);
    c.header("ETag", matched ?? etag);
    return matched !== null;
  };

  app.use(finalHeaders);
  app.use(cors(allowOrigin));
  app.use(compress());
  app.get("/", (c) => c.json(API_INDEX));
  app.get("/health", (c) => c.json({ status: "ok", dataReady: data.current() !== null }));
  app.get("/healthz", (c) => {
    const current = data.current();
    if (!current) return c.json({ status: "unavailable" }, 503, { "Retry-After": String(RETRY_WITHOUT_DATA_S) });
    return c.json({ status: "ok", version: current.version, lastPeriod: current.summary.lastPeriod, tableModified: current.summary.tableModified });
  });
  app.use("/api/*", requireData);

  app.get("/api/summary", (c) => (notModified(c) ? c.body(null, 304) : c.json(c.get("data").summary)));

  app.get("/api/neighbourhoods", (c) => (notModified(c) ? c.body(null, 304) : c.json(c.get("data").neighbourhoods)));

  app.get("/api/neighbourhoods/:code/series", (c) => {
    const code = c.req.param("code");
    if (!isAmsterdamNeighbourhoodCode(code)) return fail(c, 400, "invalid_code", `"${code}" is not an Amsterdam neighbourhood code, such as BU0363AA01.`);
    const series = c.get("data").series(code);
    if (!series) return fail(c, 404, "not_found", `Neighbourhood ${code} does not exist.`);
    return notModified(c) ? c.body(null, 304) : c.json(series);
  });

  app.get("/api/map", (c) => {
    if (notModified(c)) return c.body(null, 304);
    return c.body(c.get("data").map, 200, { "Content-Type": "application/json; charset=utf-8" });
  });

  app.notFound((c) => fail(c, 404, "not_found", `No route for ${c.req.method} ${c.req.path}.`));
  app.onError((error, c) => {
    onError(error, c);
    return fail(c, 500, "internal", "Something went wrong on the server.");
  });

  return app;
}

export type App = ReturnType<typeof createApp>;
