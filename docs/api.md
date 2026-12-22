# Open data API

[Back to the README](../README.md)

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

`GET /healthz` answers 200 with the data version once the data is loaded and 503 with `Retry-After` before that; `GET /health` only says the process is up. The downloaded files are checked against the sha256 in `manifest.json` before they are opened.

## Environment variables

The pipeline has its own variables, listed in [`apps/pipeline/README.md`](../apps/pipeline/README.md#configuration).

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
