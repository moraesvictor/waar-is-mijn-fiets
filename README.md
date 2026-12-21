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
