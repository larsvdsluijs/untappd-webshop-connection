# Heb ik dit bier al gehad?

Vergelijkt het assortiment van een bierwebshop met je Untappd-export. Angular + Tailwind; geen database, geen accounts.

## Draaien

```bash
npm install
npm run shops   # haalt Mister Hop, Beer Dudes, De Bierliefhebber, Bierbink, Bierloods22, OnderNulPuntVijf en de extra gegevens van Hoptimaal op (de eerste keer een paar uur door de productpagina's, daarna alleen nieuwe bieren)
npm start       # http://localhost:4200
npm test
npm run build   # statische site in dist/
npm run deploy  # ververst en publiceert de site nu meteen, via GitHub Actions
```

## Online

De site staat op https://larsvdsluijs.github.io/untappd-webshop-connection/. `.github/workflows/publish.yml` ververst elke nacht de assortimenten en publiceert opnieuw. Een push naar `main` publiceert alleen de app, met de assortimenten die al online staan; na het toevoegen van een shop doe je daarom ook `npm run deploy`. Lukt een shop niet, dan blijft het vorige assortiment staan en staat er een waarschuwing bij de run onder Actions.

GitHub zet een nachtelijke taak uit als er 60 dagen niets aan de repository is veranderd; onder Actions zet je hem weer aan.

## Gebruik

1. Untappd > Settings > Email & Privacy > Request Data Export. Download de check-ins (CSV).
2. Upload het via de navigatiebalk.
3. Kies daar ook een webshop. Hoptimaal en Brother Beer worden live opgehaald; Mister Hop, Beer Dudes, De Bierliefhebber, Bierbink, Bierloods22 en OnderNulPuntVijf zijn zo actueel als de laatste `npm run shops`.

## Waar staat wat

| Map | Inhoud |
|---|---|
| `src/app/features` | Navigatiebalk, filters en resultaten |
| `src/app/core` | Herkenning en het lezen van CSV-bestanden (gewone TypeScript) |
| `src/app/shops` | De webshops; een extra Shopify-shop is één regel in `shops.ts` |
| `tools` | De ophaalscripts voor de shops die niet live kunnen |

Controleer voor je een shop toevoegt hun voorwaarden en `robots.txt`. Zie [docs/ontwerp.md](docs/ontwerp.md).
