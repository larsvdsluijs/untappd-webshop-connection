import { Result, Status } from './compare';
import { normalizeName } from './normalize';

/** 'both' en 'neither' gaan over jou én die vriend. */
export type FriendChoice = 'yes' | 'no' | 'both' | 'neither';

export interface Filters {
  search: string;
  status: Status | 'all';
  /** Alle vrienden samen: 'all', 'some', 'none' of 'every'. */
  friends: string;
  /** Keuze per vriend, op naam; geen keuze betekent "maakt niet uit". */
  perFriend: Record<string, FriendChoice>;
  types: string[];
  substyles: string[];
  alcohol: string[];
  countries: string[];
  traits: string[];
  breweries: string[];
  packaging: string[];
  volumes: string[];
  abvMin: number | null;
  abvMax: number | null;
  priceMin: number | null;
  priceMax: number | null;
  ratingMin: number | null;
  sort: 'shop' | 'price-up' | 'price-down' | 'abv-up' | 'abv-down' | 'rating-down' | 'name';
}

export const NO_FILTERS: Filters = {
  search: '',
  status: 'all',
  friends: 'all',
  perFriend: {},
  types: [],
  substyles: [],
  alcohol: [],
  countries: [],
  traits: [],
  breweries: [],
  packaging: [],
  volumes: [],
  abvMin: null,
  abvMax: null,
  priceMin: null,
  priceMax: null,
  ratingMin: null,
  sort: 'shop',
};

export function volumeGroup(cl: number | undefined) {
  if (!cl) return undefined;
  if (cl <= 33) return 't/m 33 cl';
  return cl <= 50 ? '34 – 50 cl' : 'groter dan 50 cl';
}

/** Zonder gekozen waarde telt alles mee; een onbekende waarde valt buiten een ingestelde grens. */
function inRange(value: number | null | undefined, min: number | null, max: number | null) {
  if (min === null && max === null) return true;
  return value != null && (min === null || value >= min) && (max === null || value <= max);
}

const oneOf = (chosen: string[], value: string | undefined) => chosen.length === 0 || (!!value && chosen.includes(value));

function friendsMatch(choice: string, drinkers: string[], totalFriends: number) {
  if (choice === 'all') return true;
  if (choice === 'some') return drinkers.length > 0;
  if (choice === 'none') return drinkers.length === 0;
  return totalFriends > 0 && drinkers.length === totalFriends;
}

function friendMatches(result: Result, name: string, choice: FriendChoice) {
  const friend = result.friends.includes(name);
  if (choice === 'yes') return friend;
  if (choice === 'no') return !friend;
  // Twijfelgevallen ("controleren") tellen niet als zeker allebei of zeker geen van beiden.
  if (choice === 'both') return friend && result.status === 'drunk';
  return !friend && result.status === 'new';
}

export function applyFilters(results: Result[], f: Filters, totalFriends: number): Result[] {
  const term = normalizeName(f.search);
  const list = results.filter(
    (r) =>
      (f.status === 'all' || r.status === f.status) &&
      friendsMatch(f.friends, r.friends, totalFriends) &&
      Object.entries(f.perFriend).every(([name, choice]) => friendMatches(r, name, choice)) &&
      oneOf(f.types, r.type) &&
      (f.substyles.length === 0 || f.substyles.some((s) => r.substyles.includes(s))) &&
      oneOf(f.alcohol, r.alcohol) &&
      oneOf(f.countries, r.country) &&
      inRange(r.product.rating, f.ratingMin, null) &&
      // Kenmerken versmallen: een bier moet ze allemaal hebben.
      f.traits.every((t) => r.traits.includes(t)) &&
      oneOf(f.breweries, r.product.brewery) &&
      oneOf(f.packaging, r.product.packaging) &&
      oneOf(f.volumes, volumeGroup(r.product.volume)) &&
      inRange(r.product.abv, f.abvMin, f.abvMax) &&
      inRange(r.product.price, f.priceMin, f.priceMax) &&
      (!term || r.searchText.includes(term)),
  );

  if (f.sort === 'shop') return list;
  if (f.sort === 'name') return list.sort((a, b) => a.product.title.localeCompare(b.product.title, 'nl'));
  const [field, direction] = f.sort.split('-') as ['price' | 'abv' | 'rating', 'up' | 'down'];
  const sign = direction === 'up' ? 1 : -1;
  // Onbekende waarden altijd achteraan.
  return list.sort((a, b) => {
    const x = a.product[field];
    const y = b.product[field];
    if (x == null || y == null) return (x == null ? 1 : 0) - (y == null ? 1 : 0);
    return (x - y) * sign;
  });
}

/** De stijlen die voorkomen binnen de gekozen biersoorten; zonder keuze alle stijlen. */
export function substylesWithin(results: Result[], types: string[]) {
  return results.filter((r) => oneOf(types, r.type)).flatMap((r) => r.substyles);
}

export function activeCount(f: Filters) {
  const lists = f.types.length + f.substyles.length + f.alcohol.length + f.countries.length + f.traits.length + f.breweries.length + f.packaging.length + f.volumes.length;
  const singles = [f.search, f.status !== 'all', f.friends !== 'all', Object.keys(f.perFriend).length > 0, f.abvMin !== null || f.abvMax !== null, f.priceMin !== null || f.priceMax !== null, f.ratingMin !== null];
  return lists + singles.filter(Boolean).length;
}
