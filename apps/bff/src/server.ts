import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { createApp, RETRY_WITHOUT_DATA_S } from "./app.ts";
import { openData, type Data } from "./data.ts";
import { createClientIp, createRateLimiter, originPolicy, readOrigins, trustedProxies } from "./edge.ts";
import { createReleaseSync } from "./release.ts";

const port = Number(process.env.PORT ?? 3011);
const databaseFile = process.env.FIETS_DB ?? fileURLToPath(new URL("../../../data/out/fiets.duckdb", import.meta.url));
const mapFile = process.env.FIETS_MAP || undefined;
const dataRepo = process.env.FIETS_DATA_REPO?.trim() || undefined;
const refreshMs = Number(process.env.FIETS_DATA_REFRESH_HOURS ?? 6) * 3_600_000;
const production = process.env.NODE_ENV === "production";

const log = (level: "info" | "error", event: Record<string, unknown>) =>
  process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), level, ...event })}\n`);
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function localSource() {
  let current: Data | null = null;
  const load = async () => {
    try {
      current = await openData(databaseFile, mapFile);
      log("info", { msg: "data loaded", file: databaseFile, version: current.version, lastPeriod: current.summary.lastPeriod });
    } catch (error) {
      log("error", { msg: "data not loaded", file: databaseFile, error: message(error) });
    }
  };
  void load();
  setInterval(() => {
    if (!current) void load();
  }, RETRY_WITHOUT_DATA_S * 1000).unref();
  process.on("SIGHUP", () => void load());
  return { current: () => current };
}

function releaseSource(repo: string) {
  const directory = process.env.FIETS_DATA_DIR ?? join(tmpdir(), "fiets-data");
  const releases = createReleaseSync({ repo, token: process.env.GITHUB_TOKEN?.trim() || undefined, directory, open: openData });
  let timer: NodeJS.Timeout | undefined;

  const sync = async () => {
    try {
      const result = await releases.sync();
      if (result.status === "loaded") log("info", { msg: "data release loaded", repo, tag: result.tag, previous: result.previous, version: releases.current()?.version });
      if (result.status === "none") log("error", { msg: "no data release found", repo });
    } catch (error) {
      log("error", { msg: "data release not loaded", repo, tag: releases.tag(), error: message(error) });
    }
    clearTimeout(timer);
    timer = setTimeout(() => void sync(), releases.current() ? refreshMs : RETRY_WITHOUT_DATA_S * 1000).unref();
  };

  void sync();
  process.on("SIGHUP", () => void sync());
  return { current: releases.current };
}

const useRelease = dataRepo !== undefined && process.env.FIETS_DB === undefined && !existsSync(databaseFile);
const source = useRelease ? releaseSource(dataRepo) : localSource();

const fromConnection = (c: Context) => {
  try {
    return getConnInfo(c).remote.address;
  } catch {
    return undefined;
  }
};

const app = createApp(source, {
  onError: (error, c) => log("error", { msg: "request failed", path: c.req.path, error: message(error) }),
  allowOrigin: originPolicy(readOrigins(process.env.ALLOWED_ORIGINS), { allowLocalhost: !production }),
  clientIp: createClientIp(trustedProxies(process.env.TRUST_X_FORWARDED_FOR), fromConnection),
  rateLimit: createRateLimiter({ perMinute: Number(process.env.FIETS_RATE_LIMIT_PER_MINUTE ?? 300) }),
});

serve({ fetch: app.fetch, port }, () => log("info", { msg: "listening", port, dataSource: useRelease ? `release:${dataRepo}` : databaseFile }));
