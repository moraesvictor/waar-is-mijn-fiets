import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_MAP_YEAR = 2025;

export interface Config {
  cacheDir: string;
  outDir: string;
  mapYear: number;
  gpkgPath: string | null;
}

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const mapYear = Number(env.FIETS_MAP_YEAR ?? DEFAULT_MAP_YEAR);
  if (!Number.isInteger(mapYear) || mapYear < 2000) throw new Error(`FIETS_MAP_YEAR must be a year, got ${env.FIETS_MAP_YEAR}`);
  return {
    cacheDir: resolve(env.FIETS_CACHE_DIR || join(tmpdir(), "waar-is-mijn-fiets")),
    outDir: resolve(repoRoot, env.FIETS_OUT_DIR || "data/out"),
    mapYear,
    gpkgPath: env.FIETS_GPKG ? resolve(env.FIETS_GPKG) : null,
  };
}
