import { createBreweryLookup, createMatcher, KnownBeer, Match } from './match';
import { normalizeName } from './normalize';
import { ShopProduct } from './product';
import { alcoholClass, beerSubstyles, beerTraits, beerType, countryName } from './styles';

export interface Person {
  name: string;
  me: boolean;
  importedAt: string;
  beers: KnownBeer[];
}

export type Status = 'new' | 'drunk' | 'check' | 'unknown';

export interface Result {
  product: ShopProduct;
  status: Status;
  beer?: KnownBeer;
  /** Bij streng controleren: eigen bieren van deze brouwerij die het zouden kunnen zijn. */
  similar?: KnownBeer[];
  friends: string[];
  confirmed: boolean;
  answerKey: string;
  /** Wat de gebruiker eerder op de controlevraag antwoordde. */
  answer?: boolean;
  searchText: string;
  type: string;
  traits: string[];
  substyles: string[];
  alcohol?: string;
  country?: string;
}

/** De herkenning is het dure deel, dus die staat los van de antwoorden van de gebruiker. */
export function matchProducts(products: ShopProduct[], people: Person[]) {
  const catalog = new Map<number, KnownBeer>();
  const drinkers = new Map<number, Person[]>();
  for (const person of people) {
    for (const beer of person.beers) {
      catalog.set(beer.bid, beer);
      drinkers.set(beer.bid, [...(drinkers.get(beer.bid) ?? []), person]);
    }
  }
  const match = createMatcher([...catalog.values()]);
  const sameBrewery = createBreweryLookup(people.filter((p) => p.me).flatMap((p) => p.beers));
  return products.map((product) => {
    const found = match(product);
    // Met een Untappd-nummer is "niet gedronken" zeker; anders kan de naam ons op het verkeerde been zetten.
    const similar = found.kind === 'none' && !product.untappdId ? sameBrewery(product) : [];
    return { product, found, drinkers, similar };
  });
}

export function toResult(
  { product, found, drinkers, similar }: ReturnType<typeof matchProducts>[number],
  answers: Record<string, boolean>,
  strict = false,
): Result {
  const key = normalizeName(`${product.brewery ?? ''} ${product.title}`);
  const beer = found.kind === 'certain' || found.kind === 'probable' ? found.beer : undefined;
  const doubt = strict && similar.length > 0;
  const answerKey = beer ? `${key}|${beer.bid}` : doubt ? `${key}|streng` : '';
  const answer: boolean | undefined = answers[answerKey];
  const rejected = answer === false;
  const confirmed = !!beer && (answer ?? found.kind === 'certain');
  const who = beer && !rejected ? (drinkers.get(beer.bid) ?? []) : [];

  let status: Status = 'new';
  if (found.kind === 'unknown') status = 'unknown';
  // Alleen twijfel over je eigen bieren vraagt om een antwoord.
  else if (who.some((p) => p.me)) status = confirmed ? 'drunk' : 'check';
  else if (doubt) status = answer === undefined ? 'check' : answer ? 'drunk' : 'new';

  return {
    product,
    status,
    beer: rejected ? undefined : beer,
    similar: doubt ? similar : undefined,
    friends: who.filter((p) => !p.me).map((p) => p.name),
    confirmed,
    answerKey,
    answer,
    searchText: `${key} ${normalizeName(product.style ?? '')}`,
    type: beerType(product),
    traits: beerTraits(product),
    substyles: beerSubstyles(product),
    alcohol: alcoholClass(product.abv),
    country: countryName(product.country),
  };
}
