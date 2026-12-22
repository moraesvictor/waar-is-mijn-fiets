# Development

[Back to the README](../README.md)

## Running

Requires Node 22 and pnpm 11.

```sh
pnpm i
pnpm pipeline
pnpm dev
pnpm test
```

`pnpm pipeline` writes `data/out/` (see [`apps/pipeline/README.md`](../apps/pipeline/README.md)). `pnpm dev` starts the BFF on http://localhost:3011 and the site on http://localhost:5182.

## Static data files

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

## Tooling

Unit tests run on Vitest. ESLint uses the `jsx-a11y` (strict) and `react-hooks` rules. Every pull request runs lint, type checks, unit tests, the build and the end to end tests in CI.
