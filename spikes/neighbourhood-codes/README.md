# Spike: neighbourhood code stability and population cut-off

```sh
GPKG=/path/to/wijkenbuurten_2025.gpkg RAW_DIR=/path/to/cache node --no-warnings spikes/neighbourhood-codes/analyze.ts
```

Node 22.18 or newer (runs `.ts` directly, uses the built-in `node:sqlite`). `GPKG` is the PDOK "Wijken en Buurten 2025" GeoPackage (layer `buurten`). `RAW_DIR` is where the raw download is cached; both default to `$TMPDIR/waar-is-mijn-fiets/`. Raw data is never stored in the repo. The first run takes about 30 seconds; later runs read the cache.

Data snapshot used below: CBS table 47022NED as modified on 2026-12-17, periods 2012MM01 to 2026MM11.

## Questions

1. Per year 2012 to 2026, how many Amsterdam neighbourhood (BU) registrations fall on codes present in the 2025 map, and does the municipality total (GM0363) equal the sum of its BU rows?
2. Does the table re-map old periods to a current neighbourhood division, or does each period use the division of its own year?
3. What residents cut-off X should hide the per 1,000 residents rate for tiny neighbourhoods?
4. Last 12 months vs the previous 12 for the city and the top 10 neighbourhoods (sanity check for the "stable under 5%" label).
5. Which years can the neighbourhood map show reliably, and can the detail page show the long series?

## Method

- Source: CBS OData feed `https://dataderden.cbs.nl/ODataFeed/odata/47022NED/TypedDataSet`, `$format=json`, following `odata.nextLink`.
- Server side filter: `SoortMisdrijf eq '1.2.3 ' and startswith(WijkenEnBuurten,'<prefix>')` for `GM0363`, `WK0363` and `BU0363` (the filter works on the feed endpoint). Category `1.2.3 ` is "Diefstal van brom-, snor-, fietsen" and keeps its trailing space. Region keys are trimmed.
- 112,591 rows in total, 92,722 of them at BU level (518 codes x 179 months). No null values.
- Neighbourhood map: PDOK `wijkenbuurten_2025.gpkg`, layer `buurten`, `gemeentecode = 'GM0363'`: 519 neighbourhoods (517 land, 2 water).
- "Last 12 months" = the 12 most recent periods in the table (2025MM12 to 2026MM11); "previous 12" = 2024MM12 to 2025MM11.

## 1. Match with the 2025 map

| year | months | GM0363 | sum BU | BU in 2025 map | BU not in map | % not in map | GM minus sum BU | % of GM not in BU |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2012 | 12 | 10532 | 10442 | 10442 | 0 | 0.00% | 90 | 0.85% |
| 2013 | 12 | 11353 | 11299 | 11299 | 0 | 0.00% | 54 | 0.48% |
| 2014 | 12 | 12168 | 12132 | 12132 | 0 | 0.00% | 36 | 0.30% |
| 2015 | 12 | 12753 | 12707 | 12707 | 0 | 0.00% | 46 | 0.36% |
| 2016 | 12 | 11565 | 11529 | 11529 | 0 | 0.00% | 36 | 0.31% |
| 2017 | 12 | 10835 | 10800 | 10800 | 0 | 0.00% | 35 | 0.32% |
| 2018 | 12 | 11376 | 11340 | 11340 | 0 | 0.00% | 36 | 0.32% |
| 2019 | 12 | 11324 | 11307 | 11307 | 0 | 0.00% | 17 | 0.15% |
| 2020 | 12 | 10395 | 10369 | 10369 | 0 | 0.00% | 26 | 0.25% |
| 2021 | 12 | 8204 | 8195 | 8195 | 0 | 0.00% | 9 | 0.11% |
| 2022 | 12 | 10865 | 10852 | 10852 | 0 | 0.00% | 13 | 0.12% |
| 2023 | 12 | 12337 | 12322 | 12322 | 0 | 0.00% | 15 | 0.12% |
| 2024 | 12 | 11998 | 11974 | 11974 | 0 | 0.00% | 24 | 0.20% |
| 2025 | 12 | 13290 | 13272 | 13272 | 0 | 0.00% | 18 | 0.14% |
| 2026 | 11 | 11487 | 11470 | 11470 | 0 | 0.00% | 17 | 0.15% |

- Every BU registration in every year lands on a code that exists in the 2025 map: 0 unmatched.
- Code sets: the table has 518 BU codes, the 2025 map 519. The only table code missing from the map is `BU0363MK06` (new in the 2026 division), and it has 0 registrations in every month. The only map codes missing from the table are the two water polygons `BU03639997` and `BU03639998` (Groot binnenwater).
- GM0363 is always slightly larger than the sum of its BU rows: between 9 and 90 registrations per year (0.11% to 0.85%). These are registrations the police could geocode to the municipality but not to a neighbourhood. There is no "unknown" BU code; the gap only exists as the difference. It shrinks over time (under 0.25% since 2019).

## 2. Old periods use the current division

Answer: the table re-maps every period to one current division (2026). Confidence: high.

Evidence:

- CBS metadata for the table says it outright: "De gegevens per wijk- en buurt worden voor alle jaren gepresenteerd volgens de indeling van 2026."
- Every year from 2012 to 2026 has rows for the same 518 BU codes, and 456 to 489 of them have a non-zero count each year. Amsterdam redrew its neighbourhoods several times in this period (for example the 2022 merge with Weesp), so a per-year division would show codes appearing and disappearing. That never happens.
- Weesp was a separate municipality (GM0457) until March 2022. Its current Amsterdam neighbourhoods (`BU0363SB*` to `BU0363SE*`) have counts for every year since 2012 (99 in 2012, 117 in 2013, ...), and GM0457 has no rows at all. GM0363 for 2012 therefore already includes Weesp.

Consequence: the division follows the latest release. When CBS moves the table to the 2027 division, codes can change for the whole history, so the pipeline should re-download the full series on each release instead of appending months.

## 3. Population cut-off for the rate

Residents per land neighbourhood (`aantal_inwoners`, 2025 map, rounded to 5 by CBS, no secret values in Amsterdam): min 0, p10 20, p25 485, median 1,620, p75 2,775, p90 3,920, max 6,175. The distribution is strongly bimodal: a block of almost empty areas (parks, harbours, business parks, station areas) and then normal residential neighbourhoods.

| residents under | neighbourhoods | % of land | thefts last 12m | % of city last 12m |
| --- | --- | --- | --- | --- |
| 10 | 38 | 7.35% | 250 | 2.02% |
| 50 | 63 | 12.19% | 443 | 3.57% |
| 100 | 76 | 14.70% | 497 | 4.01% |
| 200 | 93 | 17.99% | 677 | 5.46% |
| 500 | 131 | 25.34% | 1157 | 9.33% |
| 1000 | 183 | 35.40% | 2236 | 18.04% |

Water neighbourhoods have 0 thefts in the last 12 months.

Small neighbourhoods with the most thefts (last 12 months):

| code | name | residents | thefts last 12m |
| --- | --- | --- | --- |
| BU0363AH06 | Leidsebuurt-Zuidoost | 315 | 98 |
| BU0363AD01 | Stationsplein e.o. | 0 | 94 |
| BU0363MC02 | Oosterpark | 105 | 68 |
| BU0363EB09 | Westergasfabriek | 0 | 58 |
| BU0363AG02 | Geelvinckbuurt | 330 | 53 |
| BU0363TA01 | Hoofdcentrum-Zuidoost | 20 | 48 |
| BU0363AE04 | Nes e.o. | 410 | 32 |
| BU0363AH05 | Leidsebuurt-Zuidwest | 170 | 32 |
| BU0363MM01 | Van der Kunbuurt | 185 | 29 |
| BU0363KP02 | RAI | 10 | 28 |
| BU0363KD05 | Museumplein | 10 | 25 |

Highest rate per 1,000 residents (last 12 months) for each candidate cut-off:

| X | neighbourhoods with a rate | median rate | top 3 |
| --- | --- | --- | --- |
| 100 | 441 | 10.3 | Oosterpark (105 res.) 648, Leidsebuurt-Zuidoost (315) 311, Zuidas-Noord (510) 278 |
| 200 | 424 | 10.2 | Leidsebuurt-Zuidoost (315) 311, Zuidas-Noord (510) 278, Geelvinckbuurt (330) 161 |
| 500 | 386 | 9.6 | Zuidas-Noord (510) 278, Rembrandtplein e.o. (880) 118, Sloterdijk Stationskwartier (1675) 109 |

Recommendation: **X = 200**. Show the rate only when the neighbourhood has at least 200 residents; below that, show the count and a "too few residents for a rate" note.

- It removes every park, station, harbour and event area (Stationsplein, Westergasfabriek, Vondelpark, Oosterpark, RAI, Museumplein, Hoofdcentrum-Zuidoost), where the rate is infinite or in the hundreds and only reflects visitors.
- It hides 93 of 517 land neighbourhoods (18%), but only 5.5% of the city's thefts, so the rate map still covers almost everything that matters.
- Above 200, the denominator is a real residential population: one extra theft changes the rate by at most 5 per 1,000.
- X = 500 would hide another 38 small inner city neighbourhoods (3.9% more thefts). They are real places where people live, and their high rate is a fair signal of a busy area, so hiding them is not needed. Zuidas-Noord (510 residents) shows that even X = 500 does not remove all commuter driven outliers; that is what the rate means, not a data error.

## 4. Last 12 months vs the previous 12

2025MM12 to 2026MM11 vs 2024MM12 to 2025MM11. Label: "stable" if the absolute change is under 5%.

| scope | last 12m | previous 12m | change |
| --- | --- | --- | --- |
| GM0363 | 12413 | 13232 | -6.2% down |
| sum of BU | 12395 | 13213 | -6.2% down |

Top 10 neighbourhoods by count:

| rank | code | name | residents | last 12m | previous 12m | change |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | BU0363TC03 | Amsterdamse Poort | 2535 | 233 | 236 | -1.3% stable |
| 2 | BU0363FA08 | Sloterdijk Stationskwartier | 1675 | 183 | 179 | +2.2% stable |
| 3 | BU0363MC01 | Oosterparkbuurt-Noordwest | 3805 | 168 | 151 | +11.3% up |
| 4 | BU0363MM04 | Julianapark | 1395 | 151 | 138 | +9.4% up |
| 5 | BU0363KP01 | Zuidas-Noord | 510 | 142 | 175 | -18.9% down |
| 6 | BU0363MC04 | Oosterparkbuurt-Zuidoost | 3605 | 123 | 110 | +11.8% up |
| 7 | BU0363SC05 | Weesp Dichtersbuurt | 1890 | 120 | 106 | +13.2% up |
| 8 | BU0363ME03 | Oostpoort | 2120 | 118 | 157 | -24.8% down |
| 9 | BU0363AG03 | Rembrandtplein e.o. | 880 | 104 | 94 | +10.6% up |
| 10 | BU0363AJ01 | Weesperbuurt | 3195 | 104 | 94 | +10.6% up |

Sanity checks:

- The top 10 include the expected busy places: shopping and station areas (Amsterdamse Poort, Sloterdijk Stationskwartier), the business district (Zuidas-Noord) and nightlife (Rembrandtplein e.o.).
- The city total is the sum of the monthly GM0363 values and the result matches the BU sum within 0.15%.
- Neighbourhood counts around 100 move by 10% to 25% year on year, so most neighbourhood labels will be "up" or "down". This is noise more than trend. A count threshold for the trend label (for example, only show up/down when both windows have at least 30 thefts) is worth considering in the UI card.
- The most recent month may be revised in later releases; the table was last modified on 2026-12-17.

## 5. Recommendation for the pipeline

- **Map years**: all years 2012 to 2026 can be shown on the neighbourhood map. The table puts every period on the current (2026) division and 100% of BU registrations match the 2025 PDOK map. The one missing code (`BU0363MK06`) has never had a registration; switch to the 2026 PDOK map once it is published.
- **Detail page**: the full monthly series from 2012MM01 can be shown per neighbourhood, with no stitching between divisions. Mention in the methodology that older years are re-mapped by CBS to today's boundaries, that 2020 and 2021 are lower because of the COVID period, and that registration rules changed in July 2018 (minor effect on this category).
- **City total**: use the GM0363 row, not the sum of the BU rows. The difference (0.1% to 0.9% a year) is registrations without a neighbourhood; mention it in the methodology.
- **Refresh**: re-download the full series on each CBS release instead of appending, because a division change rewrites the codes for all periods. Join to the map whose year matches the division stated in the table metadata.
- **Rate**: count by default, per 1,000 residents as an option, hidden below 200 residents (see question 3). Use residents from the same map year as the division.
