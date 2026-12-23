import { normalizeName } from "./normalize";

export type KnownBeer = { bid: number; name: string; brewery: string; abv: number | null };
export type Product = { title: string; brewery?: string; abv?: number | null; untappdId?: number | null };
export type Match = { kind: "certain" | "probable"; beer: KnownBeer } | { kind: "none" } | { kind: "unknown" };

// Woorden die niets zeggen over welke brouwerij het is.
const BREWERY_NOISE = new Set(
  "bierbrouwerij stadsbrouwerij brouwerij brewery brewing brasserie brauerei weissbrau birrificio cerveceria cervejaria browar brew co company craft beer beers bier the de het ltd bv".split(" "),
);
const PACKAGING = new Set("blik blikje fles flesje can bottle cl ml liter statiegeld".split(" "));
// Verschilt een van deze woorden, dan kan het een ander bier zijn.
const VARIANTS = new Set(
  "barrel aged ba bourbon whisky whiskey rum cognac port calvados imperial double dubbel triple tripel quadrupel quad dipa tipa alcoholvrij vintage edition reserva reserve cherry kriek framboos mango coffee vanilla coconut".split(" "),
);
// Verschilt een van deze, dan is het bij Untappd een ander bier en hoeft er niets gevraagd te worden.
const OTHER_BEER = new Set("barrel aged ba bourbon whisky whiskey rum cognac port calvados cask fresh".split(" "));
// Woorden die shops vrij toevoegen of weglaten; die maken een naam niet "eigen".
const GENERIC = new Set(
  "ipa dipa tipa neipa stout porter ale lager pils pilsner blond blonde sour bier beer speciaalbier trappist trappistes series edition the de het a of en and x".split(" "),
);
// Namen die alleen uit zulke woorden bestaan, zijn van veel brouwerijen tegelijk.
const COMMON = new Set(
  "premium extra original classic special session hefe weizen weissbier weiss wheat pilsener cerveza export double triple imperial pale white black golden hoppy hazy new england west coast".split(" "),
);
// Bij een alcoholvrij bier zegt de een dat wel en de ander niet: "Warsteiner Fresh" is "Fresh 0,0".
const FREE_WORDS = new Set("alcoholvrij alcoholvrije alcoholarm alcoholarme alkoholfrei alkohol alcohol free non alcoholic alc af sans alcool".split(" "));
// Wat Untappd vaak achter een naam zet en een shop weglaat ("Octopus" is "Octopus Blond").
const DESCRIPTIVE = new Set("ipa neipa stout porter ale lager pils pilsner pilsener blond blonde sour bier beer hoppy hazy new england easy original".split(" "));
const ARTICLES = new Set("la le les van den der des".split(" "));
const NUMBER = /^(\d+|ii|iii|iv|v|vi)$/;
const BUNDLE = /\b(pakket|bierpakket|proefpakket|giftpack|cadeaubon|mixbox|proefbox|adventskalender)\b/;

const isVariant = (token: string) => VARIANTS.has(token) || /^(19|20)\d\d$/.test(token) || /^(ii|iii|iv|v|vi)$/.test(token);

/** Zonder "alcoholvrij", "0.0" en "0.4". */
function withoutFreeWords(list: string[]) {
  return list.filter((t, i) => !FREE_WORDS.has(t) && t !== "0" && !(list[i - 1] === "0" && /^[1-5]$/.test(t)));
}

export function cleanTitle(title: string) {
  return title
    .replace(/€\s*\d+(?:[.,]\d{1,2})?/g, " ")
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:cl|ml|liter|l)\b/gi, " ")
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, " ");
}

// Duitse tarwebieren heten door elkaar Weisse, Weizen en Weissbier; "Hefe Weizen" is hetzelfde als "Hefeweizen".
const WHEAT = /\b(hefe ?)?(weizenbier|weizen|weijzen|weissbier|weisse|weiss)\b/g;

const tokens = (value: string) =>
  normalizeName(value)
    .replace(/\btriple\b/g, "tripel")
    .replace(WHEAT, (_, hefe) => (hefe ? "hefeweissbier" : "weissbier"))
    .split(" ")
    .filter((t) => t && !PACKAGING.has(t));

/** Woorden die maar aan één kant staan, en iets over de identiteit van het bier zeggen. */
function isDifferentBeer(product: string[], beer: string[]) {
  const numbersA = product.filter((t) => NUMBER.test(t));
  const numbersB = beer.filter((t) => NUMBER.test(t));
  // "9 Year" naast "7 Year", of de jaargang 2026 naast 2024.
  if (numbersA.length && numbersB.length && !numbersA.some((t) => numbersB.includes(t))) return true;

  const missing = (from: string[], other: string[]) => from.filter((t) => !other.some((o) => sameToken(t, o)));
  const onlyProduct = missing(product, beer);
  const onlyBeer = missing(beer, product);
  if ([...onlyProduct, ...onlyBeer].some((t) => OTHER_BEER.has(t))) return true;

  // Beide kanten een eigen naam: "Muerte de Tiki" tegenover "Oathbinder".
  const own = (list: string[]) => list.filter((t) => !GENERIC.has(t) && !NUMBER.test(t));
  // Spatieverschillen ("Hopnation" / "Hop Nation") zijn geen andere naam.
  const joinedA = product.join("");
  const joinedB = beer.join("");
  if (joinedA.includes(joinedB) || joinedB.includes(joinedA)) return false;
  return own(onlyProduct).length > 0 && own(onlyBeer).length > 0;
}

/** Gelijk, of één tikfout verschil in een langer woord. */
function sameToken(a: string, b: string) {
  if (a === b) return true;
  if (a[0] !== b[0] || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b) || a.endsWith("ipa") || b.endsWith("ipa")) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

function compare(a: string[], b: string[]) {
  const rest = [...b];
  const onlyA: string[] = [];
  let shared = 0;
  for (const token of a) {
    const index = rest.findIndex((other) => sameToken(token, other));
    if (index < 0) onlyA.push(token);
    else {
      rest.splice(index, 1);
      shared++;
    }
  }
  return { score: a.length + b.length ? (2 * shared) / (a.length + b.length) : 0, differing: [...onlyA, ...rest] };
}

/** "Scheldebrouwerij" en "Muifelbrouwerij" heten in de shop ook wel "Schelde" en "Muifel". */
const stem = (token: string) => token.replace(/^(.{4,}?)(bier)?(brouwerij|brewery|brewing)$/, "$1");

export function createMatcher(beers: KnownBeer[]) {
  const prepared = beers.flatMap((beer) => {
    const all = tokens(beer.brewery);
    const core = all
      .filter((t) => !BREWERY_NOISE.has(t))
      .map(stem);
    const breweryTokens = core.length ? core : all;
    // "Motor Oil / Motorolie" zijn twee namen voor hetzelfde bier.
    // Percentages in de naam ("Stout (2024) 14.7%") horen niet bij de naam.
    const parts = beer.name.split(" / ");
    return (parts.length > 1 ? [beer.name, ...parts] : parts).map((name) => ({ beer, breweryTokens, nameTokens: tokens(cleanTitle(name)) }));
  });

  const byId = new Map(beers.map((beer) => [beer.bid, beer]));

  return function match(product: Product): Match {
    // Linkt de shop naar Untappd, dan is er niets te raden: het nummer staat in je export of niet.
    if (product.untappdId) {
      const beer = byId.get(product.untappdId);
      return beer ? { kind: "certain", beer } : { kind: "none" };
    }
    const title = tokens(cleanTitle(product.title));
    if (BUNDLE.test(normalizeName(product.title)) || title.length === 0) return { kind: "unknown" };
    // Staat het percentage alleen in de titel, gebruik het dan toch.
    const inTitle = product.title.match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1];
    const saysFree = /\b(alcoholvrij|alcohol free|non alcoholic|sans alcool)\b/.test(normalizeName(product.title));
    const abv = product.abv ?? (inTitle ? Number(inTitle.replace(",", ".")) : saysFree ? 0 : null);
    const stated = product.brewery ? tokens(product.brewery) : [];

    let best: { beer: KnownBeer; score: number; breweryFound: boolean; exact: boolean } | undefined;
    // Bieren van deze brouwerij waar de hele shopnaam in zit, met hetzelfde percentage.
    const contained = new Map<number, { beer: KnownBeer; onlyDescriptive: boolean }>();
    for (const { beer, breweryTokens, nameTokens } of prepared) {
      // Een alcoholvrije en een gewone versie zijn nooit hetzelfde bier.
      // Bij Untappd kan 0 ook "onbekend" betekenen, dus dan sluiten we niets uit.
      if (abv != null && beer.abv != null && beer.abv > 0 && ((abv <= 0.5 && beer.abv > 1.2) || (abv > 1.2 && beer.abv <= 0.5))) continue;
      const source = [...stated, ...title].map(stem);
      // Untappd noemt soms een andere brouwerij dan de shop: Rochefort is daar "Abbaye Notre-Dame de Saint-Rémy".
      // Staat de brouwerij uit de shop in de biernaam, dan telt dat ook.
      const brand = stated.filter((t) => !BREWERY_NOISE.has(t));
      const byName = brand.length > 0 && brand.every((t) => nameTokens.includes(t));
      const breweryFound = byName || breweryTokens.every((t) => source.some((s) => sameToken(s, t)));
      // Brouwerijwoorden uit de titel halen, behalve als ze ook in de biernaam zitten.
      const strip = (list: string[]) =>
        list.filter((t) => !(breweryFound && !nameTokens.includes(t) && (BREWERY_NOISE.has(t) || breweryTokens.some((b) => sameToken(stem(t), b)))));
      const productName = strip(title);
      const beerName = strip(nameTokens);
      let left = productName.length ? productName : title;
      let right = beerName.length ? beerName : nameTokens;
      // Alleen als we de brouwerij kennen en er aan beide kanten een biernaam overblijft.
      if (abv != null && abv <= 0.5 && breweryFound && productName.length && beerName.length) {
        const [shortLeft, shortRight] = [withoutFreeWords(left), withoutFreeWords(right)];
        if (shortLeft.length && shortRight.length) [left, right] = [shortLeft, shortRight];
      }
      if (byName) {
        left = left.filter((t) => !/^trappistes?$/.test(t));
        right = right.filter((t) => !/^trappistes?$/.test(t));
      }
      if (breweryFound && isDifferentBeer(left, right)) continue;
      const result = compare(left, right);
      const difference = abv != null && beer.abv != null ? Math.abs(abv - beer.abv) : null;
      const extra = right.filter((t) => !left.some((l) => sameToken(l, t)));
      if (
        breweryFound &&
        difference !== null &&
        difference <= 0.2 &&
        left.some((t) => !GENERIC.has(t) && !NUMBER.test(t)) &&
        left.every((t) => right.some((r) => sameToken(t, r))) &&
        !extra.some(isVariant)
      ) {
        contained.set(beer.bid, { beer, onlyDescriptive: extra.every((t) => DESCRIPTIVE.has(t)) });
      }
      // Recepten en etiketten schelen vaak een paar tienden; pas boven 1% twijfelen we.
      const abvDiffers = difference !== null && difference > 1;
      const score = result.score + (breweryFound ? 0.2 : 0) - (abvDiffers ? 0.15 : 0);
      if (!best || score > best.score) {
        const sameName = result.score >= 0.99 && !result.differing.some(isVariant);
        // Herkennen we de brouwerij niet (Vedett valt bij Untappd onder Duvel Moortgat), dan moeten
        // de hele biernaam van minstens twee woorden in de titel staan en het percentage kloppen.
        // Noemt de shop een andere brouwerij, dan is een gelijke naam niet genoeg.
        const ownWords = nameTokens.filter((t) => !GENERIC.has(t) && !COMMON.has(t) && !NUMBER.test(t));
        const nameProves =
          stated.length === 0 &&
          ownWords.length >= 2 &&
          difference !== null &&
          difference <= 0.2 &&
          nameTokens.every((t) => title.includes(t));
        const exact = breweryFound ? sameName && !abvDiffers : nameProves && !title.some((t) => isVariant(t) && !nameTokens.includes(t));
        best = { beer, score, breweryFound, exact };
      }
    }

    if (best?.exact) return { kind: "certain", beer: best.beer };
    // Past er maar één bier en laat de shop alleen de stijl weg, dan is het dat bier.
    const [first] = contained.values();
    if (contained.size === 1 && first.onlyDescriptive) return { kind: "certain", beer: first.beer };
    if (!best) return { kind: "none" };
    const nameScore = best.score - (best.breweryFound ? 0.2 : 0);
    // Liever een keer te vaak laten controleren dan een bekend bier als nieuw tonen.
    if (nameScore >= (best.breweryFound ? 0.5 : 0.8)) return { kind: "probable", beer: best.beer };
    return first ? { kind: "probable", beer: first.beer } : { kind: "none" };
  };
}

/**
 * Voor "streng controleren": de bieren van dezelfde brouwerij met ongeveer hetzelfde percentage.
 * Bewust ruim: één woord van de brouwerijnaam in de titel is genoeg.
 */
export function createBreweryLookup(beers: KnownBeer[]) {
  const byWord = new Map<string, KnownBeer[]>();
  const words = (value: string) => tokens(value).filter((t) => t.length > 2 && !BREWERY_NOISE.has(t) && !ARTICLES.has(t));
  for (const beer of beers) {
    for (const word of new Set(words(beer.brewery))) byWord.set(word, [...(byWord.get(word) ?? []), beer]);
  }
  return (product: Product) => {
    const found = new Set(words(`${product.brewery ?? ""} ${product.title}`).flatMap((word) => byWord.get(word) ?? []));
    return [...found].filter((b) => product.abv == null || !b.abv || Math.abs(product.abv - b.abv) <= 0.5);
  };
}
