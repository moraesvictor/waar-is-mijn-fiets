import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readConfig } from "./config.ts";

describe("readConfig", () => {
  it("uses defaults outside the repo for the cache and data/out for the output", () => {
    const config = readConfig({});
    expect(config.cacheDir).toBe(join(tmpdir(), "waar-is-mijn-fiets"));
    expect(config.outDir.endsWith(join("data", "out"))).toBe(true);
    expect(config.mapYear).toBe(2025);
    expect(config.gpkgPath).toBeNull();
  });

  it("reads overrides from the environment", () => {
    const config = readConfig({ FIETS_CACHE_DIR: "/cache", FIETS_OUT_DIR: "/out", FIETS_MAP_YEAR: "2026", FIETS_GPKG: "/maps/wb.gpkg" });
    expect(config).toEqual({ cacheDir: "/cache", outDir: "/out", mapYear: 2026, gpkgPath: "/maps/wb.gpkg" });
  });

  it("rejects an invalid map year", () => {
    expect(() => readConfig({ FIETS_MAP_YEAR: "latest" })).toThrow(/FIETS_MAP_YEAR/);
  });
});
