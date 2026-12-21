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
| `FIETS_DATA_REPO` | unset | `owner/repo` whose latest `data-*` release the BFF downloads when there is no local database (and `FIETS_DB` is unset) |
| `FIETS_DATA_DIR` | `<tmp>/fiets-data` | where the downloaded release files are kept |
| `FIETS_DATA_REFRESH_HOURS` | `6` | how often the BFF checks for a newer data release and swaps it in without a restart |
| `GITHUB_TOKEN` | unset | optional, raises the GitHub API rate limit for the release check |
| `ALLOWED_ORIGINS` | unset | comma separated origins allowed by CORS; outside production `http://localhost:*` is always allowed |
| `TRUST_X_FORWARDED_FOR` | unset | number of trusted proxies; the per client limit then uses that entry from the right of `X-Forwarded-For` (`1` on Render) |
| `FIETS_RATE_LIMIT_PER_MINUTE` | `300` | requests per client per minute on `/api/*` |
| `FIETS_BFF_URL` | `http://localhost:3011` | where the Vite dev server proxies `/api` |
| `VITE_API_BASE_URL` | unset | build time BFF origin for the site, such as `https://waar-is-mijn-fiets-bff.onrender.com`; unset uses `/api` on the same origin |

`GET /healthz` answers 200 with the data version once the data is loaded and 503 with `Retry-After` before that; `GET /health` only says the process is up. The downloaded files are checked against the sha256 in `manifest.json` before they are opened.

## Data releases

On the 20th of every month the `Data refresh` workflow checks whether CBS table 47022NED changed since the last release. If it did, it runs the pipeline and publishes `fiets.duckdb`, the neighbourhood TopoJSON and a `manifest.json` (table modified date, periods, map year, sizes and sha256) as a GitHub Release tagged `data-YYYY-MM` after the month of the table update. A manual run with `force` publishes anyway. Data: CBS / Politie, CC BY 4.0.

## Deploy

The BFF runs on Render (free plan, Frankfurt) from `render.yaml` and `apps/bff/Dockerfile`. It downloads the latest `data-*` release at startup, so the image carries no data. Render deploys on every push to `main` that touches the BFF once CI passes. The site runs on Cloudflare Workers static assets from `apps/web/wrangler.jsonc`; the `Web on Cloudflare` workflow deploys it after CI passes on `main` and skips with a notice while the secrets are missing. On the free plan the BFF sleeps when idle, so the first visit can take up to a minute: the site says the server is waking up and keeps retrying.

To create once:

1. Render: New, Blueprint, pick this repository. It reads `render.yaml` and creates `waar-is-mijn-fiets-bff`. When asked for `ALLOWED_ORIGINS`, enter the site address without a trailing slash, `https://waar-is-mijn-fiets.<subdomain>.workers.dev`.
2. Cloudflare: an API token from the "Edit Cloudflare Workers" template (Account, Workers Scripts, Edit) and the account id from the dashboard.
3. GitHub, Settings, Secrets and variables, Actions:
   - secret `CLOUDFLARE_API_TOKEN`
   - secret `CLOUDFLARE_ACCOUNT_ID`
   - variable `BFF_URL` = `https://waar-is-mijn-fiets-bff.onrender.com` (the workflow falls back to this value)
4. Run `Web on Cloudflare` once from the Actions tab, or push to `main`.

Expected URLs:

- site: `https://waar-is-mijn-fiets.<subdomain>.workers.dev`
- BFF: `https://waar-is-mijn-fiets-bff.onrender.com` (`/healthz`, `/api/summary`)

Locally: `docker build -f apps/bff/Dockerfile -t fiets-bff .` then `docker run -p 10000:10000 -e FIETS_DATA_REPO=moraesvictor/waar-is-mijn-fiets fiets-bff`; for the site, `pnpm --filter @fiets/web build` and `pnpm --filter @fiets/web cloudflare:dev` serve `dist` like Workers does, SPA fallback and `_headers` included.
