# Waar Is Mijn Fiets?

[Nederlands](README.nl.md)

A map of registered bike and moped thefts in Amsterdam, neighbourhood by neighbourhood, built from Dutch police open data. In English and Dutch.

**Live demo: https://waar-is-mijn-fiets.moraesvictorgk.workers.dev**

![Map of Amsterdam with every neighbourhood coloured by the number of registered bike and moped thefts in the last 12 months. A side panel shows an address search and the city total of 12,413.](docs/img/map-desktop.png)

## The problem

The Dutch police publish how many bike and moped thefts they register per neighbourhood and per month. The figures are open, but they sit in a large statistical table with codes instead of places, so they do not answer simple questions:

1. **How many thefts are registered in my neighbourhood**, and how does it compare with the rest of the city?
2. **Is it going up or down?**
3. **My bike is gone. What do I do now?**

In the 12 months from December 2025 to November 2026 the police registered 12,413 thefts in Amsterdam, 6.2% fewer than in the 12 months before.

## What the data cannot tell you

- **Only registered thefts.** Many thefts are never reported, so the real number is higher. The willingness to report can also differ between neighbourhoods.
- **Bikes and mopeds are one category.** The police count bicycles, mopeds and light mopeds together, attempts included. The data cannot separate them.
- **Neighbourhood level only.** There are no streets, addresses or exact places in the source, and the site does not suggest otherwise.
- **No rate under 200 residents.** In a park or a station area, a rate per resident says more about visitors than about risk. This hides the rate, never the count, in 93 of the 517 neighbourhoods.
- **No trend on small numbers.** A change is only labelled when both 12 month periods have 30 or more thefts, and under 5% it is called stable. With the data up to November 2026, 386 of the 517 neighbourhoods get no label.

## Features

| Neighbourhood detail | Ranking |
| --- | --- |
| ![Page of the neighbourhood Amsterdamse Poort: 233 thefts in the last 12 months, 91.9 per 1,000 residents, ranked 1st of 517, and a monthly line chart since January 2012.](docs/img/neighbourhood.png) | ![Ranking table of all 517 neighbourhoods with a search field, quick sort buttons, thefts in the last 12 months, the change and the rate per 1,000 residents.](docs/img/ranking.png) |

| Stolen bike guide | Map on a phone screen |
| --- | --- |
| ![Guide titled "My bike was stolen, now what?" with numbered steps. The first step is to check that the city did not remove the bike.](docs/img/stolen-guide.png) | <img src="docs/img/map-phone.png" width="260" alt="Map at phone size with the neighbourhood Amsterdamse Poort outlined in black and a panel with its figures at the bottom."> |

- **Map** by number of thefts or per 1,000 residents, with a link that opens a chosen neighbourhood.
- **Address and postcode search** that takes you to the right neighbourhood.
- **Neighbourhood page** with the monthly series since 2012, the share of the city total and the rank.
- **Ranking** of all 517 neighbourhoods, searchable and sortable.
- **Stolen bike guide** with five steps, parking advice and links to the official pages of the police, the vehicle authority (RDW), the city and the railway company (NS).
- **About the data** page with the source, the definitions and the breaks in the series.

## Key technical decisions

| Decision | Why |
| --- | --- |
| **Static files instead of a live API** | The data changes once a month, but the free API server sleeps when idle and one first response took 13.5 s. The site now reads 520 JSON files from its own origin, written at deploy time by the API code itself, so every calculation exists once. All 520 files were identical to the API responses. ([#16](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/16)) |
| **Download the full series every time** | CBS, the Dutch statistics office, remaps every year to the current neighbourhood boundaries. Appending months would mix two divisions. A spike checked that every neighbourhood registration from 2012 to 2026 falls on a code in the 2025 map. ([spike](spikes/neighbourhood-codes/README.md)) |
| **City total from the municipality row** | Some thefts are registered without a neighbourhood. Adding up the neighbourhoods would miss 0.1% to 0.9% a year. ([spike](spikes/neighbourhood-codes/README.md#1-match-with-the-2025-map)) |
| **Rate hidden under 200 residents** | Cut-offs of 100, 200 and 500 were compared. 200 removes parks, stations and event areas, and the hidden neighbourhoods hold only 5.5% of the thefts. 500 would also hide 38 small neighbourhoods where people really live. ([spike](spikes/neighbourhood-codes/README.md#3-population-cut-off-for-the-rate)) |
| **DuckDB file as a GitHub Release** | The pipeline publishes one database file of about 1.8 MB with a sha256 manifest. There is no database server to run, and a deploy checks the hash before it uses the file. ([data releases](docs/deploy.md#data-releases)) |
| **Borders simplified together** | The pipeline keeps about 10% of the points and preserves shared borders, so neighbouring shapes still fit together. The map file is 138 KB, about 40 KB compressed. ([#4](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/4)) |
| **Map library only on the map page** | It adds about 270 KB of compressed JavaScript, against about 103 KB for the main bundle. On the map page it downloads alongside the data instead of after it. ([#21](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/21)) |
| **Search through PDOK** | The address service of the Dutch government is free and needs no key. When it returns no neighbourhood code, the browser matches the point to the map shapes. Only the typed text is sent, without cookies. ([#17](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/17)) |
| **Links instead of a bike park layer** | The city's open data on bike parks dates from 2020 and no longer opens, and the alternative misses five garages the city lists. A wrong pin could send someone to the wrong place, so the guide links to the official pages. ([#22](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/22)) |
| **Translations checked by a test** | Page addresses, dates and numbers follow the language. A test fails when English and Dutch differ in keys, plural forms or parameters. ([#15](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/15)) |

```mermaid
flowchart LR
  cbs[("CBS / Politie<br/>table 47022NED")] --> pipeline["apps/pipeline"]
  pdok[("PDOK<br/>neighbourhood map")] --> pipeline
  pipeline --> release[("GitHub Release<br/>DuckDB + TopoJSON")]
  release --> bff["apps/bff"]
  bff -- "JSON files at deploy" --> web["apps/web<br/>Cloudflare Workers"]
  bff --> api["Open data API<br/>Render"]
```

## Accessibility

- **The map is not the only way in.** The same figures are in a table, and the map itself works with the arrow keys, Enter and Esc.
- **axe runs on every main screen** in both languages, at desktop and phone size, against WCAG 2.0, 2.1 and 2.2, levels A and AA. A violation fails CI, and the site is not deployed.
- **An audit looked for what axe does not see**: hidden focus, reflow at 400% zoom, map label contrast and forced colours. It led to fixes in all four areas, most of them covered by tests. ([#20](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/20))
- **Colour is not the only signal.** Change labels have an icon and text, and neighbourhoods without a rate are hatched.

Two design points are open: the map has no buttons to pan, and neighbouring colour classes have low contrast with each other. The site has not been tested with a screen reader or on a physical phone, and the audit used Chromium only.

## Performance

Lighthouse 13.9 performance score, before and after the loading work in [#21](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/21):

| Page | Score | Layout shift (CLS) |
| --- | --- | --- |
| Home | 92 to 98 | 0.151 to 0.000 |
| Map | 70 to 88 | 0.222 to 0.019 |
| Ranking | 61 to 89 | 0.649 to 0.003 |
| Neighbourhood | 76 to 95 | 0.582 to 0.000 |
| Stolen bike guide | 98 to 98 | 0.057 to 0.000 |

Conditions: median of 5 runs, production build served locally, simulated mobile (headless Chrome on a computer in use, mobile profile, network and CPU slowed down through DevTools). These are not measurements of the live site or of real phones.

## Running locally

Requires Node 22 and pnpm 11.

```sh
pnpm i
pnpm dev:web
```

This downloads the latest data release and starts the site on http://localhost:5182. No keys or accounts are needed.

| Command | What it does |
| --- | --- |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Checks and unit tests |
| `pnpm e2e` | Builds the site and runs Playwright and axe |
| `pnpm pipeline` | Builds the data from the CBS and PDOK sources |
| `pnpm data` | Writes the static data files again |
| `pnpm dev` | Site and API together, after `pnpm pipeline` |

More detail:

- [Development](docs/development.md): static data files and end to end tests
- [Open data API](docs/api.md): routes, response shapes and environment variables
- [Data releases and deploy](docs/deploy.md): monthly refresh, Render and Cloudflare
- [Pipeline](apps/pipeline/README.md): steps, output and configuration

## Structure

A pnpm monorepo, TypeScript throughout.

| Path | What it is |
| --- | --- |
| [`apps/web`](apps/web) | The site: React, Vite, MapLibre GL |
| [`apps/bff`](apps/bff) | The API, which also writes the static files: Hono, DuckDB |
| [`apps/pipeline`](apps/pipeline) | Downloads and prepares the data |
| [`apps/e2e`](apps/e2e) | Playwright and axe tests of the built site |
| [`packages/core`](packages/core) | Shared types and rules, such as the 200 residents and 30 thefts limits |
| [`spikes`](spikes) | The data research behind the decisions |

## Data sources and licences

The code is under the [MIT licence](LICENSE). The theft data is under CC BY 4.0 from its sources:

- **Thefts:** CBS / Politie, table [47022NED](https://dataderden.cbs.nl/ODataFeed/odata/47022NED), category 1.2.3 "Diefstal van brom-, snor-, fietsen", [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site adds the totals over 12 months, the rates and the change labels.
- **Neighbourhood shapes and residents:** CBS Wijken en Buurten 2025, published by [PDOK](https://www.pdok.nl), simplified for the web.
- **Basemap:** [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org), data from [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- **Address search:** PDOK Locatieserver.

This is an independent project, not a site of the police, CBS or the city of Amsterdam.

## Credits

Code by [Victor Moraes](https://github.com/moraesvictor).
