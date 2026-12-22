# Waar Is Mijn Fiets?

A map of bike and moped thefts by neighbourhood in Amsterdam, built from Dutch police open data (CBS table 47022NED, CC BY 4.0). The site will be available in English and Dutch. Work in progress.

## Stack

pnpm monorepo with TypeScript everywhere:

- `apps/web`: Vite + React
- `apps/bff`: Hono on Node
- `apps/pipeline`: Node scripts that prepare the data (`pnpm pipeline`, see `apps/pipeline/README.md`)
- `packages/core`: shared types and rules
- `apps/e2e`: Playwright and axe tests of the built site (see End to end tests)
- Vitest for tests, ESLint with `jsx-a11y` and `react-hooks`

## Running

Requires Node 22 and pnpm 11.

```sh
pnpm i
pnpm pipeline
pnpm dev
pnpm test
```

`pnpm pipeline` writes `data/out/` (see `apps/pipeline/README.md`). `pnpm dev` starts the BFF on http://localhost:3011 and the site on http://localhost:5182.

The site does not call the BFF. It reads static JSON files from its own origin under `/data/`, written by the BFF code itself (`apps/bff/src/static.ts` asks the BFF app for every route in process), so there is one implementation of every calculation:

| file | same content as |
| --- | --- |
| `/data/summary.json` | `GET /api/summary` |
| `/data/neighbourhoods.json` | `GET /api/neighbourhoods` |
| `/data/map.json` | `GET /api/map` |
| `/data/series/<code>.json` | `GET /api/neighbourhoods/<code>/series`, one file per neighbourhood |

`pnpm data` writes them to `apps/web/public/data/` (ignored by git) from `data/out/fiets.duckdb` when it exists, or else from the latest `data-*` release of `FIETS_DATA_REPO` (default `moraesvictor/waar-is-mijn-fiets`), checked against the sha256 in its `manifest.json`. `pnpm dev` writes them first when they are missing; run `pnpm data` again after `pnpm pipeline` or a new release. Vite serves `public/` in dev and copies it into `dist/` on build.

## End to end tests

`pnpm e2e` builds the site, serves it with Vite preview on http://localhost:5192 (`E2E_PORT` changes the port) and runs Playwright in English and Dutch, at 1280 px and 390 px. It covers the main flows and checks every main screen with axe against WCAG 2.0, 2.1 and 2.2, levels A and AA; any violation fails the run.

- The data is the BFF test fixture written by the same static export as in production, plus a small made up map in `apps/e2e/src/site.ts`. Nothing comes from the network: the OpenFreeMap style is replaced by a plain background, the address search answers from a PDOK stub, and a request to any other origin fails the test. The security headers come from `apps/web/public/_headers`.
- The map runs on real WebGL, drawn in software by Chromium (SwiftShader).
- axe does not see inside the map canvas and does not replace a check with a screen reader.
- Chromium is installed once with `pnpm --filter @fiets/e2e exec playwright install chromium`. To use an installed Chrome instead: `E2E_CHANNEL=chrome pnpm e2e`.

In CI it is a separate job, and the site is only deployed when it passes too. On failure the job keeps the Playwright report, with traces, for 7 days.

## Open data API

The BFF stays online as a public, read only API: https://waar-is-mijn-fiets-bff.onrender.com. It runs on a free plan that sleeps when idle, so the first request after a quiet spell can take up to a minute. `GET /` lists the routes with examples.

| route | response |
| --- | --- |
| `GET /api/summary` | city total of the last 12 months (the `GM0363` row) against the previous 12, periods and table modified date |
| `GET /api/neighbourhoods` | every neighbourhood with district code and name (`null` for a database without the `districts` table), residents, last and previous 12 months, change and rate per 1,000 residents (`null` under 200 residents) |
| `GET /api/neighbourhoods/:code/series` | monthly counts since 2012; 400 for an invalid code, 404 for an unknown one |
| `GET /api/map` | the neighbourhood TopoJSON |
| `GET /healthz` | data version and last period once the data is loaded, 503 before that |

Response shapes (types in `packages/core/src/api.ts`):

```text
GET /api/summary
{ "city": { "last": { "from": "2025MM12", "to": "2026MM11", "thefts": 12000 },
            "previous": { "from": "2024MM12", "to": "2025MM11", "thefts": 13200 },
            "changePercent": -9.09, "trend": "down" },
  "firstPeriod": "2012MM01", "lastPeriod": "2026MM11", "tableModified": "2026-12-17T02:00:00",
  "source": "...", "sourceUrl": "...", "licence": "CC BY 4.0" }

GET /api/neighbourhoods
{ "lastPeriod": "2026MM11", "last": { "from": "2025MM12", "to": "2026MM11" }, "previous": { "from": "2024MM12", "to": "2025MM11" },
  "neighbourhoods": [ { "code": "BU0363AA01", "name": "Planciusbuurt-Noord", "district": "WK0363AA", "districtName": "Haarlemmerbuurt",
                        "residents": 325, "last": 40, "previous": 60, "change": { "percent": -33.33, "trend": "down" }, "rate": 123.08 } ] }

GET /api/neighbourhoods/BU0363AA01/series
{ "code": "BU0363AA01", "name": "Planciusbuurt-Noord", "from": "2012MM01", "to": "2026MM11",
  "months": [ { "period": "2012MM01", "thefts": 2 } ] }
```

`trend` is `up`, `down`, `stable` or `insufficient`. Responses carry an `ETag` based on the data version and answer `304` to `If-None-Match`. Errors are JSON: `{ "error": "not_found", "message": "..." }`. Data: CBS / Politie, CC BY 4.0.

| variable | default | |
| --- | --- | --- |
| `PORT` | `3011` | BFF port |
| `FIETS_DB` | `data/out/fiets.duckdb` | DuckDB file written by the pipeline |
| `FIETS_MAP` | `neighbourhoods-<map year>.topojson` next to the database | TopoJSON served by `/api/map` |
| `FIETS_DATA_REPO` | unset | `owner/repo` whose latest `data-*` release the BFF downloads when there is no local database (and `FIETS_DB` is unset) |
| `FIETS_DATA_DIR` | `<tmp>/fiets-data` | where the downloaded release files are kept |
| `FIETS_DATA_REFRESH_HOURS` | `6` | how often the BFF checks for a newer data release and swaps it in without a restart |
| `GITHUB_TOKEN` | unset | optional, raises the GitHub API rate limit for the release check |
| `ALLOWED_ORIGINS` | unset | comma separated origins allowed by CORS; outside production `http://localhost:*` is always allowed |
| `TRUST_X_FORWARDED_FOR` | unset | number of trusted proxies; the per client limit then uses that entry from the right of `X-Forwarded-For` (`1` on Render) |
| `FIETS_RATE_LIMIT_PER_MINUTE` | `300` | requests per client per minute on `/api/*` |

`GET /healthz` answers 200 with the data version once the data is loaded and 503 with `Retry-After` before that; `GET /health` only says the process is up. The downloaded files are checked against the sha256 in `manifest.json` before they are opened.

## Data releases

On the 20th of every month the `Data refresh` workflow checks whether CBS table 47022NED changed since the last release. If it did, it runs the pipeline and publishes `fiets.duckdb`, the neighbourhood TopoJSON and a `manifest.json` (table modified date, periods, map year, sizes and sha256) as a GitHub Release tagged `data-YYYY-MM` after the month of the table update. A manual run with `force` publishes anyway. After publishing it starts the `Web on Cloudflare` workflow, which writes the static data from the new release and deploys the site; the BFF picks the release up on its own within `FIETS_DATA_REFRESH_HOURS`. Data: CBS / Politie, CC BY 4.0.

## Deploy

The BFF runs on Render (free plan, Frankfurt) from `render.yaml` and `apps/bff/Dockerfile`. It downloads the latest `data-*` release at startup, so the image carries no data. Render deploys on every push to `main` that touches the BFF once CI passes. The site runs on Cloudflare Workers static assets from `apps/web/wrangler.jsonc`, with its data files under `/data/` (see Running); the `Web on Cloudflare` workflow runs `pnpm data` and deploys it after CI passes on `main`, when started by `Data refresh`, or by hand, and skips with a notice while the secrets are missing. `apps/web/public/_headers` sets the security headers and `Cache-Control: public, max-age=300, stale-while-revalidate=86400` on `/data/*`: the file names do not change between releases, so browsers check for a new version after five minutes. The site never waits for the BFF, which may sleep on the free plan.

Files that exist are served straight from the static assets. `apps/web/worker/index.ts` only runs for requests that match no file and are not page visits: a missing file under `/assets/` or `/data/` gets a 404 with `no-store` instead of the site page with status 200, which browsers would keep under the cache rules of those folders (a year for `/assets/`). This happens for a short while after a deploy, and to pages left open across one.

To create once:

1. Render: New, Blueprint, pick this repository. It reads `render.yaml` and creates `waar-is-mijn-fiets-bff`. When asked for `ALLOWED_ORIGINS`, enter the site address without a trailing slash, `https://waar-is-mijn-fiets.<subdomain>.workers.dev`.
2. Cloudflare: an API token from the "Edit Cloudflare Workers" template (Account, Workers Scripts, Edit) and the account id from the dashboard.
3. GitHub, Settings, Secrets and variables, Actions:
   - secret `CLOUDFLARE_API_TOKEN`
   - secret `CLOUDFLARE_ACCOUNT_ID`
4. Run `Web on Cloudflare` once from the Actions tab, or push to `main`.

Expected URLs:

- site: `https://waar-is-mijn-fiets.<subdomain>.workers.dev`
- API: `https://waar-is-mijn-fiets-bff.onrender.com` (`/`, `/healthz`, `/api/summary`)

Locally: `docker build -f apps/bff/Dockerfile -t fiets-bff .` then `docker run -p 10000:10000 -e FIETS_DATA_REPO=moraesvictor/waar-is-mijn-fiets fiets-bff`; for the site, `pnpm data`, `pnpm --filter @fiets/web build` and `pnpm --filter @fiets/web cloudflare:dev` serve `dist` like Workers does, SPA fallback and `_headers` included.
