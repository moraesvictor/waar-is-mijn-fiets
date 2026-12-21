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
pnpm dev
pnpm test
```

## Data releases

On the 20th of every month the `Data refresh` workflow checks whether CBS table 47022NED changed since the last release. If it did, it runs the pipeline and publishes `fiets.duckdb`, the neighbourhood TopoJSON and a `manifest.json` (table modified date, periods, map year, sizes and sha256) as a GitHub Release tagged `data-YYYY-MM` after the month of the table update. A manual run with `force` publishes anyway. Data: CBS / Politie, CC BY 4.0.
