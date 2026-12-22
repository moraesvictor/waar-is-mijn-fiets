# Waar Is Mijn Fiets?

[English](README.md)

Een kaart van geregistreerde fiets- en brommerdiefstallen in Amsterdam, buurt voor buurt, op basis van open data van de politie. In het Nederlands en Engels.

**Live demo: https://waar-is-mijn-fiets.moraesvictorgk.workers.dev**

![Kaart van Amsterdam waarop elke buurt is gekleurd naar het aantal geregistreerde fiets- en brommerdiefstallen in de afgelopen 12 maanden. In het paneel ernaast staan een zoekveld voor adressen en het totaal van de stad: 12.413.](docs/img/map-desktop.png)

De schermafbeeldingen komen uit de Engelse versie van de site.

## Het probleem

De politie publiceert per buurt en per maand hoeveel fiets- en brommerdiefstallen ze registreert. Die cijfers zijn open, maar staan in een grote statistische tabel met codes in plaats van plaatsen. Op simpele vragen krijg je zo geen antwoord:

1. **Hoeveel diefstallen zijn er in mijn buurt geregistreerd**, en hoe verhoudt dat zich tot de rest van de stad?
2. **Worden het er meer of minder?**
3. **Mijn fiets is weg. Wat moet ik nu doen?**

In de 12 maanden van december 2025 tot en met november 2026 registreerde de politie 12.413 diefstallen in Amsterdam, 6,2% minder dan in de 12 maanden ervoor.

## Wat de data je niet vertelt

- **Alleen geregistreerde diefstallen.** Van veel diefstallen wordt nooit aangifte gedaan, dus in werkelijkheid zijn het er meer. Hoe vaak mensen aangifte doen, kan ook per buurt verschillen.
- **Fietsen en brommers vormen één categorie.** De politie telt fietsen, bromfietsen en snorfietsen samen, inclusief pogingen tot diefstal. In de data zijn ze niet te scheiden.
- **Alleen op buurtniveau.** De bron bevat geen straten, adressen of exacte plekken, en de site wekt die indruk ook niet.
- **Geen cijfer per 1.000 inwoners onder 200 inwoners.** In een park of stationsgebied zegt zo'n cijfer meer over bezoekers dan over risico. In 93 van de 517 buurten zie je daarom alleen het aantal.
- **Geen trend bij kleine aantallen.** Een verandering krijgt alleen een label als beide perioden van 12 maanden 30 of meer diefstallen hebben. Onder 5% heet het stabiel. Met de data tot en met november 2026 krijgen 386 van de 517 buurten geen label.

## Wat je ermee kunt

| Buurtpagina | Ranglijst |
| --- | --- |
| ![Pagina van de buurt Amsterdamse Poort: 233 diefstallen in de afgelopen 12 maanden, 91,9 per 1.000 inwoners, plaats 1 van 517, en een lijngrafiek per maand sinds januari 2012.](docs/img/neighbourhood.png) | ![Ranglijst van alle 517 buurten met een zoekveld, knoppen om snel te sorteren, diefstallen in de afgelopen 12 maanden, de verandering en het cijfer per 1.000 inwoners.](docs/img/ranking.png) |

| Hulp bij een gestolen fiets | Kaart op telefoonformaat |
| --- | --- |
| ![Pagina "My bike was stolen, now what?" met genummerde stappen. De eerste stap is nagaan of de gemeente de fiets heeft weggehaald.](docs/img/stolen-guide.png) | <img src="docs/img/map-phone.png" width="260" alt="Kaart op telefoonformaat met een zwarte rand om de buurt Amsterdamse Poort en onderaan een paneel met de cijfers."> |

- **Kaart** naar aantal diefstallen of per 1.000 inwoners, met een link die een gekozen buurt opent.
- **Zoeken op adres en postcode**, waarna je meteen de juiste buurt ziet.
- **Buurtpagina** met de cijfers per maand sinds 2012, het aandeel in het totaal van de stad en de plaats op de ranglijst.
- **Ranglijst** van alle 517 buurten, die je kunt doorzoeken en sorteren.
- **Hulp bij een gestolen fiets** met vijf stappen, parkeertips en links naar de officiële pagina's van de politie, de RDW, de gemeente en NS.
- **Over de data**, een pagina met de bron, de definities en de breuken in de reeks.

## Belangrijkste technische keuzes

| Keuze | Waarom |
| --- | --- |
| **Statische bestanden in plaats van een live API** | De data verandert één keer per maand, maar de gratis API-server valt in slaap als niemand hem gebruikt. Eén eerste antwoord duurde 13,5 s. De site leest nu 520 JSON-bestanden van het eigen domein. De API-code schrijft die zelf bij elke deploy, dus elke berekening bestaat maar één keer. Alle 520 bestanden waren gelijk aan de antwoorden van de API. ([#16](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/16)) |
| **Elke keer de volledige reeks downloaden** | Het CBS zet alle jaren om naar de huidige buurtindeling. Alleen nieuwe maanden toevoegen zou twee indelingen mengen. Uit een spike bleek dat elke registratie op buurtniveau van 2012 tot en met 2026 op een code in de kaart van 2025 valt. ([spike](spikes/neighbourhood-codes/README.md)) |
| **Totaal van de stad uit de gemeenterij** | Sommige diefstallen zijn zonder buurt geregistreerd. Als je de buurten optelt, mis je 0,1% tot 0,9% per jaar. ([spike](spikes/neighbourhood-codes/README.md#1-match-with-the-2025-map)) |
| **Geen cijfer per 1.000 inwoners onder 200 inwoners** | Grenzen van 100, 200 en 500 zijn vergeleken. Met 200 vallen parken, stations en evenemententerreinen weg, en de verborgen buurten hebben samen maar 5,5% van de diefstallen. Met 500 verdwijnen ook 38 kleine buurten waar echt mensen wonen. ([spike](spikes/neighbourhood-codes/README.md#3-population-cut-off-for-the-rate)) |
| **DuckDB-bestand als GitHub Release** | De pipeline publiceert één databasebestand van ongeveer 1,8 MB met een sha256-manifest. Er hoeft geen databaseserver te draaien, en een deploy controleert de hash voordat het bestand wordt gebruikt. ([datareleases](docs/deploy.md#data-releases)) |
| **Grenzen samen vereenvoudigd** | De pipeline houdt ongeveer 10% van de punten over en bewaart gedeelde grenzen, zodat buurten op elkaar blijven aansluiten. Het kaartbestand is 138 KB, gecomprimeerd ongeveer 40 KB. ([#4](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/4)) |
| **Kaartbibliotheek alleen op de kaartpagina** | Die voegt ongeveer 270 KB aan gecomprimeerde JavaScript toe, tegen ongeveer 103 KB voor de hoofdbundel. Op de kaartpagina wordt ze tegelijk met de data gedownload, niet pas erna. ([#21](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/21)) |
| **Zoeken via PDOK** | De adresdienst van de overheid is gratis en werkt zonder sleutel. Geeft die geen buurtcode terug, dan zoekt de browser het punt op in de buurtgrenzen. Alleen de getypte tekst wordt verstuurd, zonder cookies. ([#17](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/17)) |
| **Links in plaats van een kaartlaag met stallingen** | De open data van de gemeente over stallingen komt uit 2020 en is niet meer te openen. In het alternatief ontbreken vijf stallingen die de gemeente noemt. Een verkeerde plek op de kaart kan je de verkeerde kant op sturen, dus de site verwijst naar de officiële pagina's. ([#22](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/22)) |
| **Vertalingen gecontroleerd door een test** | Webadressen, datums en getallen volgen de taal. Een test faalt als sleutels, meervoudsvormen of parameters in het Engels en Nederlands verschillen. ([#15](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/15)) |

```mermaid
flowchart LR
  cbs[("CBS / Politie<br/>tabel 47022NED")] --> pipeline["apps/pipeline"]
  pdok[("PDOK<br/>buurtkaart")] --> pipeline
  pipeline --> release[("GitHub Release<br/>DuckDB + TopoJSON")]
  release --> bff["apps/bff"]
  bff -- "JSON-bestanden bij deploy" --> web["apps/web<br/>Cloudflare Workers"]
  bff --> api["Open data API<br/>Render"]
```

## Toegankelijkheid

- **Je hebt de kaart niet per se nodig.** Dezelfde cijfers staan in een tabel, en de kaart zelf werkt met de pijltjestoetsen, Enter en Esc.
- **axe controleert elk hoofdscherm** in beide talen, op computer- en telefoonformaat, volgens WCAG 2.0, 2.1 en 2.2, niveau A en AA. Bij een overtreding faalt de CI en gaat de site niet live.
- **Een audit zocht naar wat axe niet ziet**: verborgen focus, herschikking bij 400% zoom, contrast van kaartlabels en geforceerde kleuren. Op alle vier de punten zijn fouten opgelost, de meeste met een test erbij. ([#20](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/20))
- **Kleur is niet het enige signaal.** Labels voor verandering hebben een icoon en tekst, en buurten zonder cijfer per 1.000 inwoners zijn gearceerd.

Twee ontwerppunten staan nog open: de kaart heeft geen knoppen om te verschuiven, en kleurklassen die op elkaar volgen hebben onderling weinig contrast. De site is niet getest met een schermlezer of op een echte telefoon, en de audit is alleen in Chromium gedaan.

## Prestaties

Prestatiescore van Lighthouse 13.9, voor en na de verbeteringen aan het laden in [#21](https://github.com/moraesvictor/waar-is-mijn-fiets/pull/21):

| Pagina | Score | Verschuiving van de lay-out (CLS) |
| --- | --- | --- |
| Startpagina | 92 naar 98 | 0,151 naar 0,000 |
| Kaart | 70 naar 88 | 0,222 naar 0,019 |
| Ranglijst | 61 naar 89 | 0,649 naar 0,003 |
| Buurt | 76 naar 95 | 0,582 naar 0,000 |
| Hulp bij een gestolen fiets | 98 naar 98 | 0,057 naar 0,000 |

Omstandigheden: mediaan van 5 metingen, lokaal geserveerde productiebuild, gesimuleerde mobiel (headless Chrome op een computer die in gebruik was, mobiel profiel, netwerk en CPU vertraagd via DevTools). Dit zijn geen metingen van de live site of van echte telefoons.

## Lokaal draaien

Je hebt Node 22 en pnpm 11 nodig.

```sh
pnpm i
pnpm dev:web
```

Dit downloadt de nieuwste datarelease en start de site op http://localhost:5182. Je hebt geen sleutels of accounts nodig.

| Commando | Wat het doet |
| --- | --- |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Controles en unittests |
| `pnpm e2e` | Bouwt de site en draait Playwright en axe |
| `pnpm pipeline` | Maakt de data uit de bronnen van het CBS en PDOK |
| `pnpm data` | Schrijft de statische databestanden opnieuw |
| `pnpm dev` | Site en API samen, na `pnpm pipeline` |

Meer details, in het Engels:

- [Development](docs/development.md): statische databestanden en end-to-endtests
- [Open data API](docs/api.md): routes, antwoorden en omgevingsvariabelen
- [Data releases and deploy](docs/deploy.md): maandelijkse update, Render en Cloudflare
- [Pipeline](apps/pipeline/README.md): stappen, uitvoer en configuratie

## Structuur

Een pnpm-monorepo, volledig in TypeScript.

| Pad | Wat het is |
| --- | --- |
| [`apps/web`](apps/web) | De site: React, Vite, MapLibre GL |
| [`apps/bff`](apps/bff) | De API, die ook de statische bestanden schrijft: Hono, DuckDB |
| [`apps/pipeline`](apps/pipeline) | Downloadt de data en bereidt die voor |
| [`apps/e2e`](apps/e2e) | Tests van de gebouwde site met Playwright en axe |
| [`packages/core`](packages/core) | Gedeelde types en regels, zoals de grenzen van 200 inwoners en 30 diefstallen |
| [`spikes`](spikes) | Het dataonderzoek achter de keuzes |

## Databronnen en licenties

De code valt onder de [MIT-licentie](LICENSE). De diefstaldata valt onder CC BY 4.0 van de bronnen:

- **Diefstallen:** CBS / Politie, tabel [47022NED](https://dataderden.cbs.nl/ODataFeed/odata/47022NED), categorie 1.2.3 "Diefstal van brom-, snor-, fietsen", [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). De site berekent zelf de totalen over 12 maanden, de cijfers per 1.000 inwoners en de labels voor verandering.
- **Buurtgrenzen en inwoners:** CBS Wijken en Buurten 2025, gepubliceerd door [PDOK](https://www.pdok.nl), vereenvoudigd voor het web.
- **Ondergrond:** [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org), data van bijdragers aan [OpenStreetMap](https://www.openstreetmap.org/copyright).
- **Adressen zoeken:** PDOK Locatieserver.

Dit is een onafhankelijk project, geen site van de politie, het CBS of de gemeente Amsterdam.

## Credits

Code door [Victor Moraes](https://github.com/moraesvictor).
