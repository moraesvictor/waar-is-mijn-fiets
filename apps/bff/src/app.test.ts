import type { NeighbourhoodsResponse, SeriesResponse, SummaryResponse } from "@fiets/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp, type App } from "./app.ts";
import { openData, type Data } from "./data.ts";
import { createFixture, topology } from "./test/fixture.ts";

let data: Data;
let app: App;
const disposers: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const fixture = await createFixture();
  disposers.push(fixture.dispose);
  data = await openData(fixture.file);
  app = createApp(data);
});

afterAll(() => Promise.all(disposers.map((dispose) => dispose())));

const get = (path: string, headers: Record<string, string> = {}) => app.request(path, { headers });

describe("GET /", () => {
  it("lists the routes with examples that answer 200", async () => {
    const res = await get("/");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { routes: { path: string; example: string }[] };
    expect(body.routes.map((route) => route.path)).toEqual(["/api/summary", "/api/neighbourhoods", "/api/neighbourhoods/:code/series", "/api/map", "/healthz"]);
    for (const route of body.routes) expect((await get(route.example)).status).toBe(200);
  });
});

describe("GET /health", () => {
  it("answers ok", async () => {
    const res = await get("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", dataReady: true });
  });
});

describe("GET /api/summary", () => {
  it("returns the city comparison from the GM0363 rows", async () => {
    const res = await get("/api/summary");
    expect(res.status).toBe(200);
    const body = (await res.json()) as SummaryResponse;
    expect(body.city.last).toEqual({ from: "2025MM12", to: "2026MM11", thefts: 12000 });
    expect(body.city.previous).toEqual({ from: "2024MM12", to: "2025MM11", thefts: 13200 });
    expect(body.city.changePercent).toBeCloseTo(-9.09, 2);
    expect(body.city.trend).toBe("down");
    expect(body).toMatchObject({ firstPeriod: "2012MM01", lastPeriod: "2026MM11", tableModified: "2026-12-17T02:00:00", licence: "CC BY 4.0" });
  });
});

describe("GET /api/neighbourhoods", () => {
  it("returns counts, change and rate for every neighbourhood", async () => {
    const body = (await (await get("/api/neighbourhoods")).json()) as NeighbourhoodsResponse;
    expect(body.last).toEqual({ from: "2025MM12", to: "2026MM11" });
    expect(body.previous).toEqual({ from: "2024MM12", to: "2025MM11" });
    expect(body.neighbourhoods.map((n) => n.code)).toEqual(["BU0363AA01", "BU0363AD01", "BU0363AH05"]);
    const [planciusbuurt, stationsplein, leidsebuurt] = body.neighbourhoods;
    expect(planciusbuurt).toMatchObject({ name: "Planciusbuurt-Noord", district: "WK0363AA", districtName: "Haarlemmerbuurt", residents: 325, last: 40, previous: 60, change: { trend: "down" } });
    expect(planciusbuurt?.change.percent).toBeCloseTo(-33.33, 2);
    expect(planciusbuurt?.rate).toBeCloseTo(123.08, 2);
    expect(stationsplein).toMatchObject({ districtName: null, residents: null, last: 12, previous: 0, change: { percent: null, trend: "insufficient" }, rate: null });
    expect(leidsebuurt).toMatchObject({ residents: 170, last: 48, previous: 48, change: { percent: 0, trend: "stable" }, rate: null });
  });
});

describe("GET /api/neighbourhoods/:code/series", () => {
  it("returns every month since 2012", async () => {
    const body = (await (await get("/api/neighbourhoods/BU0363AA01/series")).json()) as SeriesResponse;
    expect(body).toMatchObject({ code: "BU0363AA01", name: "Planciusbuurt-Noord", from: "2012MM01", to: "2026MM11" });
    expect(body.months).toHaveLength(179);
    expect(body.months[0]).toEqual({ period: "2012MM01", thefts: 2 });
    expect(body.months.at(-1)).toEqual({ period: "2026MM11", thefts: 3 });
  });

  it("rejects an invalid code with 400", async () => {
    for (const code of ["BU0599AA01", "bu0363aa01", "GM0363", "x"]) {
      const res = await get(`/api/neighbourhoods/${code}/series`);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ error: "invalid_code" });
      expect(res.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("answers 404 for an unknown neighbourhood", async () => {
    const res = await get("/api/neighbourhoods/BU0363ZZ99/series");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found", message: "Neighbourhood BU0363ZZ99 does not exist." });
    expect(res.headers.get("etag")).toBeNull();
  });
});

describe("GET /api/map", () => {
  it("returns the TopoJSON", async () => {
    const res = await get("/api/map");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.text()).toBe(topology);
  });
});

describe("caching", () => {
  it.each(["/api/summary", "/api/neighbourhoods", "/api/neighbourhoods/BU0363AA01/series", "/api/map"])("%s has ETag, Cache-Control and answers 304", async (path) => {
    const res = await get(path);
    const etag = res.headers.get("etag") ?? "";
    expect(etag).toMatch(/^"[\w-]+"$/);
    expect(res.headers.get("cache-control")).toContain("max-age=300");
    expect(res.headers.get("vary")).toContain("Accept-Encoding");
    const again = await get(path, { "if-none-match": etag });
    expect(again.status).toBe(304);
    expect(await again.text()).toBe("");
  });

  it("gives each route its own ETag", async () => {
    const tags = await Promise.all(["/api/summary", "/api/neighbourhoods", "/api/map"].map(async (path) => (await get(path)).headers.get("etag")));
    expect(new Set(tags).size).toBe(3);
  });

  it("accepts a weak or compressed ETag", async () => {
    const etag = (await get("/api/summary")).headers.get("etag") ?? "";
    const gzip = `W/${etag.slice(0, -1)}-gzip"`;
    expect((await get("/api/summary", { "if-none-match": `"other", ${gzip}` })).status).toBe(304);
  });

  it("changes the ETag when the table modified date changes", async () => {
    const fixture = await createFixture({ tableModified: "2027-01-20T02:00:00" });
    disposers.push(fixture.dispose);
    const newer = createApp(await openData(fixture.file));
    const before = (await get("/api/summary")).headers.get("etag");
    const after = (await newer.request("/api/summary")).headers.get("etag");
    expect(after).not.toBe(before);
    expect((await newer.request("/api/summary", { headers: { "if-none-match": before ?? "" } })).status).toBe(200);
  });

  it("changes the ETag when the data changes under the same table date", async () => {
    const fixture = await createFixture({ districts: [] });
    disposers.push(fixture.dispose);
    const withoutNames = createApp(await openData(fixture.file));
    const before = (await withoutNames.request("/api/neighbourhoods")).headers.get("etag");
    const after = (await get("/api/neighbourhoods")).headers.get("etag");
    expect(after).not.toBe(before);
    expect((await get("/api/neighbourhoods", { "if-none-match": before ?? "" })).status).toBe(200);
  });

  it("compresses large responses", async () => {
    const res = await get("/api/neighbourhoods", { "accept-encoding": "gzip" });
    expect(res.headers.get("content-encoding")).toBe("gzip");
    expect(res.headers.get("etag")).toMatch(/-gzip"$/);
  });
});

describe("errors", () => {
  it("answers 503 with Retry-After while the data is not loaded", async () => {
    const res = await createApp({ current: () => null }).request("/api/summary");
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("60");
    expect(await res.json()).toMatchObject({ error: "unavailable" });
  });

  it("answers 404 in JSON for unknown routes", async () => {
    const res = await get("/api/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found", message: "No route for GET /api/nope." });
  });

  it("answers 500 in JSON when a handler throws", async () => {
    const errors: unknown[] = [];
    const broken = createApp({ ...data, series: () => { throw new Error("boom"); } }, { onError: (error) => errors.push(error) });
    const res = await broken.request("/api/neighbourhoods/BU0363AA01/series");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "internal", message: "Something went wrong on the server." });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(errors).toHaveLength(1);
  });

  it("sets security headers", async () => {
    const res = await get("/api/summary");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

describe("GET /healthz", () => {
  it("answers ok with the data version", async () => {
    const res = await get("/healthz");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "ok", version: data.version, lastPeriod: "2026MM11", tableModified: "2026-12-17T02:00:00" });
  });

  it("answers 503 with Retry-After while the data is loading", async () => {
    const res = await createApp({ current: () => null }).request("/healthz");
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("60");
  });
});

describe("CORS", () => {
  const front = "https://waar-is-mijn-fiets.example.workers.dev";
  const withCors = () => createApp(data, { allowOrigin: (origin) => origin === front });

  it("allows the configured origin and exposes Retry-After", async () => {
    const res = await withCors().request("/api/summary", { headers: { origin: front } });
    expect(res.headers.get("access-control-allow-origin")).toBe(front);
    expect(res.headers.get("access-control-expose-headers")).toContain("Retry-After");
    expect(res.headers.get("vary")).toBe("Accept-Encoding, Origin");
  });

  it("ignores other origins", async () => {
    const res = await withCors().request("/api/summary", { headers: { origin: "https://evil.example" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("answers the preflight", async () => {
    const res = await withCors().request("/api/summary", {
      method: "OPTIONS",
      headers: { origin: front, "access-control-request-method": "GET", "access-control-request-headers": "if-none-match" },
    });
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(front);
    expect(res.headers.get("access-control-allow-methods")).toBe("GET, HEAD");
  });

  it("answers CORS on 503 so the site can read Retry-After", async () => {
    const res = await createApp({ current: () => null }, { allowOrigin: () => true }).request("/api/summary", { headers: { origin: front } });
    expect(res.status).toBe(503);
    expect(res.headers.get("access-control-allow-origin")).toBe(front);
  });
});

describe("rate limit", () => {
  it("answers 429 with Retry-After for a client over the limit", async () => {
    const limited = createApp(data, { clientIp: () => "198.51.100.1", rateLimit: (client) => (client === "198.51.100.1" ? { allowed: false, retryAfterS: 30 } : { allowed: true }) });
    const res = await limited.request("/api/summary");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("30");
  });
});
