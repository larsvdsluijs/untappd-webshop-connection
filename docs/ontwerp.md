# Ontwerp

Stand: 23-12-2026.

## Keuze: geen database

Alles draait in de browser. Per bestelling laad je de actuele Untappd-export en de bieren uit de webshop. Geladen check-ins en jouw antwoorden op twijfelgevallen blijven in `localStorage` van die browser. Vrienden gebruiken dezelfde site met hun eigen bestand.

## Untappd

- API niet gebruikt: de [voorwaarden](https://untappd.com/terms/api) verplichten onder meer dagelijks wissen en verbieden analyse.
- Scrapen verboden volgens de [gebruiksvoorwaarden](https://untappd.com/terms).
- Wel: de officiële export (Email & Privacy), ook voor gratis accounts.

## Webshops

Gecontroleerd op 23-12-2026.

| Shop | Hoe | Voorwaarden |
|---|---|---|
| Hoptimaal | browser leest `/products.json`; `tools/fetch-hoptimaal.mjs` vult aan uit de overzichtspagina's, zonder filter-URL's | niets over automatisch ophalen |
| Brother Beer | idem | niets over automatisch ophalen |
| Mister Hop | `tools/fetch-misterhop.mjs`, 1 pagina per 2 s | niets over automatisch ophalen; robots.txt staat het toe |
| Beer Republic | niet opgenomen | verbieden crawlen en scrapen (12i) |
| Beerwulf, Hellobier | niet opgenomen | beperken hergebruik |
| Beerdome | niet opgenomen | blokkeert AI-crawlers op productpagina's |

Hoptimaal biedt programma's ook een UCP/MCP-ingang (https://hoptimaal.com/agents.md) en vraagt die te gebruiken voor winkelacties. De app plaatst niets in een winkelwagen en leest alleen het openbare assortiment.

## Matching

`src/app/core/match.ts`. Linkt de productpagina naar Untappd (Hoptimaal, De Bierliefhebber, Bierbink, OnderNulPuntVijf), dan telt alleen dat nummer. Anders vergelijken we namen; met "Streng controleren" wordt een bier van een brouwerij uit je export, met ongeveer hetzelfde percentage, "Controleren" in plaats van nieuw. Zeker = brouwerij herkend, naam gelijk, geen variantwoord of jaartal dat verschilt, ABV binnen 0,5. Twijfel over een eigen bier wordt "Controleren". Pakketten zijn "Onbekend".

Beperking: een bier dat in geen geladen export staat, telt als nieuw. Een sterk afwijkende schrijfwijze kan dus gemist worden.

## Later toegevoegde en afgevallen shops (23 december 2026)

- Toegevoegd: Beer Dudes en De Bierliefhebber (openbare WooCommerce-productlijst, via `tools/fetch-woo.mjs`). In hun robots.txt en algemene voorwaarden is geen verbod op geautomatiseerd ophalen gevonden.
- Niet toegevoegd: BierXL (disclaimer verbiedt hergebruik zonder schriftelijke toestemming); GeheimBiertje, Dare to Drink Different, Hop in Craftbier en Uiltje (weren AI-crawlers in robots.txt).
- Daarna toegevoegd: Bierbink (`tools/fetch-bierbink.mjs`, overzichtspagina's) en Bierloods22 (`tools/fetch-bierloods22.mjs`, Lightspeed `?format=json`, 2 s tussen verzoeken zoals hun robots.txt vraagt). In hun robots.txt en voorwaarden is geen verbod gevonden.
- Niet verder onderzocht: Hops & Hopes (geen openbare productlijst).
- Daarna toegevoegd: OnderNulPuntVijf (`tools/fetch-ondernulpuntvijf.mjs`, productlijst in de winkelpagina en per nieuw bier de productpagina, 2 s tussen verzoeken). In hun robots.txt en voorwaarden is geen verbod gevonden.
