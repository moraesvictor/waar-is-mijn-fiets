# Pipeline

Builds the data behind the map: monthly bike and moped thefts per Amsterdam neighbourhood.

```sh
pnpm pipeline
```

Requires Node 22 and network access. A run takes about 30 seconds with an empty cache and a few seconds after that.

Every download prefers IPv4 (CI runners often have no IPv6 route) and is tried up to 6 times. Network errors (`fetch failed`, `ETIMEDOUT`, `ECONNRESET`, `ENETUNREACH`, `EAI_AGAIN` and similar), 429 and 5xx wait 2, 4, 8, 16 and 30 seconds with jitter (between 30 seconds and a minute in total), or the `Retry-After` the server sends. Other 4xx fail at once. Each retry is logged with the host, the attempt and the reason, and the final error names the host and the last cause.

## What it does

1. Reads the table info of CBS table 47022NED (modified date and the neighbourhood division in use).
2. Downloads category `1.2.3 ` (theft of mopeds, scooters and bicycles) for `GM0363`, `WK0363*` and `BU0363*` through the OData feed, following `odata.nextLink`, with retries and backoff, plus the `WK0363*` district names from the `WijkenEnBuurten` dimension. The full series is downloaded for every new table release, because CBS re-maps all periods to the current division.
3. Reads the land neighbourhoods of Amsterdam (`GM0363`, `water = 'NEE'`) from the PDOK Wijken en Buurten GeoPackage, reprojects them from EPSG:28992 to WGS84 and simplifies them to about 10% of the points while keeping shared borders.
4. Writes the outputs and prints a summary with the city total of the last 12 months against the previous 12.

## Output

Written to `data/out/` (gitignored):

| file | content |
| --- | --- |
| `fiets.duckdb` | tables `neighbourhoods` (code, name, district_code, residents), `districts` (code, name), `neighbourhood_monthly` (code, period, year, month, thefts, zeros included), `city_monthly` (the `GM0363` row, not the sum of neighbourhoods) and `metadata` (source, licence CC BY 4.0, table modified date, first and last period, division year, map year, generated at) |
| `neighbourhoods-<year>.topojson` | object `neighbourhoods` with properties `code`, `name` and `district` |

Rates per 1,000 residents (hidden under 200 residents) and the last 12 months comparison (at least 30 thefts in each window, "stable" under 5%) live in `@fiets/core`.

## Configuration

| variable | default | |
| --- | --- | --- |
| `FIETS_OUT_DIR` | `data/out` | output directory, relative to the repo root |
| `FIETS_CACHE_DIR` | `<os temp dir>/waar-is-mijn-fiets` | downloads; never inside the repo |
| `FIETS_MAP_YEAR` | `2025` | PDOK map year |
| `FIETS_GPKG` | | local `wijkenbuurten_<year>.gpkg`; skips the 220 MB download |

Source: CBS / Politie, table 47022NED, CC BY 4.0. Map: CBS / PDOK Wijken en Buurten.
