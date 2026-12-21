# Waar Is Mijn Fiets?

A map of bike and moped thefts by neighbourhood in Amsterdam, built from Dutch police open data (CBS table 47022NED, CC BY 4.0). The site will be available in English and Dutch. Work in progress.

## Stack

pnpm monorepo with TypeScript everywhere:

- `apps/web`: Vite + React
- `apps/bff`: Hono on Node
- `apps/pipeline`: Node scripts that prepare the data (`pnpm pipeline`, see `apps/pipeline/README.md`)
- `packages/core`: shared types and rules
- Vitest for tests, ESLint with `jsx-a11y` and `react-hooks`

## Running

Requires Node 22 and pnpm 11.

```sh
pnpm i
pnpm pipeline
pnpm dev
pnpm test
```

`pnpm pipeline` writes `data/out/` (see `apps/pipeline/README.md`). `pnpm dev` starts the BFF on http://localhost:3011 and the site on http://localhost:5182, which proxies `/api` to the BFF.

## BFF

| route | |
| --- | --- |
| `GET /api/summary` | city total of the last 12 months (the `GM0363` row) against the previous 12, periods and table modified date |
| `GET /api/neighbourhoods` | every neighbourhood with district code and name (`null` for a database without the `districts` table), residents, last and previous 12 months, change and rate per 1,000 residents (`null` under 200 residents) |
| `GET /api/neighbourhoods/:code/series` | monthly counts since 2012; 400 for an invalid code, 404 for an unknown one |
| `GET /api/map` | the neighbourhood TopoJSON |

Responses carry an `ETag` based on the table modified date and answer `304` to `If-None-Match`. Errors are JSON: `{ "error": "not_found", "message": "..." }`.

| variable | default | |
| --- | --- | --- |
| `PORT` | `3011` | BFF port |
| `FIETS_DB` | `data/out/fiets.duckdb` | DuckDB file written by the pipeline |
| `FIETS_MAP` | `neighbourhoods-<map year>.topojson` next to the database | TopoJSON served by `/api/map` |
| `FIETS_BFF_URL` | `http://localhost:3011` | where the Vite dev server proxies `/api` |

## Data releases

On the 20th of every month the `Data refresh` workflow checks whether CBS table 47022NED changed since the last release. If it did, it runs the pipeline and publishes `fiets.duckdb`, the neighbourhood TopoJSON and a `manifest.json` (table modified date, periods, map year, sizes and sha256) as a GitHub Release tagged `data-YYYY-MM` after the month of the table update. A manual run with `force` publishes anyway. Data: CBS / Politie, CC BY 4.0.
