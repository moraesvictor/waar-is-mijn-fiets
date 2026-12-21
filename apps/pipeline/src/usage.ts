import { AMSTERDAM_MUNICIPALITY_CODE } from "@fiets/core";

export function usage(): string {
  return [
    "Usage: pnpm pipeline [help]",
    "",
    `Builds bike and moped theft counts by neighbourhood for Amsterdam (${AMSTERDAM_MUNICIPALITY_CODE}).`,
    "",
    "Environment:",
    "  FIETS_OUT_DIR    output directory (default data/out)",
    "  FIETS_CACHE_DIR  download cache (default <os temp dir>/waar-is-mijn-fiets)",
    "  FIETS_MAP_YEAR   PDOK wijkenbuurten map year (default 2025)",
    "  FIETS_GPKG       local wijkenbuurten GeoPackage, skips the download",
  ].join("\n");
}
