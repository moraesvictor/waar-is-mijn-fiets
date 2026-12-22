import { describe, expect, it, vi } from "vitest";
import worker from "./index.ts";

const site = "https://site.test";

function ask(path: string) {
  const ASSETS = { fetch: vi.fn(async () => new Response("<!doctype html>", { headers: { "content-type": "text/html" } })) };
  return { ASSETS, response: worker.fetch(new Request(`${site}${path}`), { ASSETS }) };
}

describe("requests without a static file", () => {
  it.each(["/assets/index-old.js", "/data/series/BU0363ZZ99.json"])("answers 404 for %s and keeps it out of every cache", async (path) => {
    const { ASSETS, response } = ask(path);
    const { status, headers } = await response;
    expect(status).toBe(404);
    expect(headers.get("cache-control")).toBe("no-store");
    expect(headers.get("content-type")).not.toContain("html");
    expect(ASSETS.fetch).not.toHaveBeenCalled();
  });

  it.each(["/", "/en/map", "/nl/buurt/BU0363AA01"])("leaves the page %s to the static assets", async (path) => {
    const { ASSETS, response } = ask(path);
    expect(await (await response).text()).toContain("<!doctype html>");
    expect(ASSETS.fetch).toHaveBeenCalledOnce();
  });
});
