import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp, RETRY_WITHOUT_DATA_S } from "./app.ts";
import { openData, type Data } from "./data.ts";

const port = Number(process.env.PORT ?? 3011);
const databaseFile = process.env.FIETS_DB ?? fileURLToPath(new URL("../../../data/out/fiets.duckdb", import.meta.url));
const mapFile = process.env.FIETS_MAP || undefined;

const log = (level: "info" | "error", event: Record<string, unknown>) =>
  process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), level, ...event })}\n`);

let current: Data | null = null;

async function load() {
  try {
    current = await openData(databaseFile, mapFile);
    log("info", { msg: "data loaded", file: databaseFile, version: current.version, lastPeriod: current.summary.lastPeriod });
  } catch (error) {
    log("error", { msg: "data not loaded", file: databaseFile, error: error instanceof Error ? error.message : String(error) });
  }
}

await load();
setInterval(() => {
  if (!current) void load();
}, RETRY_WITHOUT_DATA_S * 1000).unref();
process.on("SIGHUP", () => void load());

const app = createApp(
  { current: () => current },
  { onError: (error, c) => log("error", { msg: "request failed", path: c.req.path, error: error instanceof Error ? error.message : String(error) }) },
);

serve({ fetch: app.fetch, port }, () => log("info", { msg: "listening", port, dataReady: current !== null }));
