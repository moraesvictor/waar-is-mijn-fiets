# Data releases and deploy

[Back to the README](../README.md)

## Data releases

On the 20th of every month the `Data refresh` workflow checks whether CBS table 47022NED changed since the last release. If it did, it runs the pipeline and publishes `fiets.duckdb`, the neighbourhood TopoJSON and a `manifest.json` (table modified date, periods, map year, sizes and sha256) as a GitHub Release tagged `data-YYYY-MM` after the month of the table update. A manual run with `force` publishes anyway. After publishing it starts the `Web on Cloudflare` workflow, which writes the static data from the new release and deploys the site; the BFF picks the release up on its own within `FIETS_DATA_REFRESH_HOURS`. Data: CBS / Politie, CC BY 4.0.

## Deploy

The BFF runs on Render (free plan, Frankfurt) from `render.yaml` and `apps/bff/Dockerfile`. It downloads the latest `data-*` release at startup, so the image carries no data. Render deploys on every push to `main` that touches the BFF once CI passes. The site runs on Cloudflare Workers static assets from `apps/web/wrangler.jsonc`, with its data files under `/data/` (see [Static data files](development.md#static-data-files)); the `Web on Cloudflare` workflow runs `pnpm data` and deploys it after CI passes on `main`, when started by `Data refresh`, or by hand, and skips with a notice while the secrets are missing. `apps/web/public/_headers` sets the security headers and `Cache-Control: public, max-age=300, stale-while-revalidate=86400` on `/data/*`: the file names do not change between releases, so browsers check for a new version after five minutes. The site never waits for the BFF, which may sleep on the free plan.

Files that exist are served straight from the static assets. `apps/web/worker/index.ts` only runs for requests that match no file and are not page visits: a missing file under `/assets/` or `/data/` gets a 404 with `no-store` instead of the site page with status 200, which browsers would keep under the cache rules of those folders (a year for `/assets/`). This happens for a short while after a deploy, and to pages left open across one.

## First time setup

1. Render: New, Blueprint, pick this repository. It reads `render.yaml` and creates `waar-is-mijn-fiets-bff`. When asked for `ALLOWED_ORIGINS`, enter the site address without a trailing slash, `https://waar-is-mijn-fiets.<subdomain>.workers.dev`.
2. Cloudflare: an API token from the "Edit Cloudflare Workers" template (Account, Workers Scripts, Edit) and the account id from the dashboard.
3. GitHub, Settings, Secrets and variables, Actions:
   - secret `CLOUDFLARE_API_TOKEN`
   - secret `CLOUDFLARE_ACCOUNT_ID`
4. Run `Web on Cloudflare` once from the Actions tab, or push to `main`.

## Expected URLs

- site: `https://waar-is-mijn-fiets.<subdomain>.workers.dev`
- API: `https://waar-is-mijn-fiets-bff.onrender.com` (`/`, `/healthz`, `/api/summary`)

## Running the deployed setup locally

`docker build -f apps/bff/Dockerfile -t fiets-bff .` then `docker run -p 10000:10000 -e FIETS_DATA_REPO=moraesvictor/waar-is-mijn-fiets fiets-bff`; for the site, `pnpm data`, `pnpm --filter @fiets/web build` and `pnpm --filter @fiets/web cloudflare:dev` serve `dist` like Workers does, SPA fallback and `_headers` included.
