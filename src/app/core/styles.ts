import { normalizeName } from './normalize';
import { ShopProduct } from './product';

// Volgorde telt: de eerste die past wint ("Black IPA" is IPA, "Pastry Sour" is Sour).
const TYPES: [string, RegExp][] = [
  ['IPA', /\b(\w*ipa|india pale ale)\b/],
  ['Sour', /\b(\w*sour|zuur\w*|gose|lambic|lambiek|geuze\w*|berliner)\b/],
  ['Stout', /\b\w*stout\b/],
  ['Porter', /\bporter\b/],
  ['Barley Wine', /\b(barley ?wine|wheat ?wine)\b/],
  ['Quadrupel', /\b(quadrupel|quadruple|quad)\b/],
  ['Tripel', /\b(tripel|triple)\b/],
  ['Dubbel', /\b(dubbel|dubbelbier)\b/],
  ['Wit & Weizen', /\b(wit|witbier|weizen\w*|weisse|weiss|hefe\w*|wheat)\b/],
  ['Saison', /\b(saison|farmhouse)\b/],
  ['Bok', /\b(\w*bok|bock|doppelbock)\b/],
  ['Pils & Lager', /\b(pils\w*|pilsner|lager|helles|kolsch)\b/],
  ['Pale Ale', /\b(pale ale|apa)\b/],
  ['Blond', /\b(blond|blonde)\b/],
  ['Amber & Bruin', /\b(amber|bruin|brown|red ale)\b/],
  ['Mede & Cider', /\b(mead|mede|cider)\b/],
  ['Fruitbier', /\b(fruit\w*|kriek|framboos|radler)\b/],
];

export const OTHER = 'Overig';

/** Eerst wat de shop als stijl geeft, dan de titel, dan de omschrijving. */
export function beerType(product: ShopProduct): string {
  for (const source of [product.style, product.title, product.hint]) {
    const text = normalizeName(source ?? '');
    const found = text && TYPES.find(([, pattern]) => pattern.test(text));
    if (found) return found[0];
  }
  return OTHER;
}

const TRAITS: [string, (text: string, product: ShopProduct) => boolean][] = [
  ['Barrel aged', (t) => /\b(barrel aged|ba|bourbon|whisk(e)?y|cognac|calvados)\b/.test(t)],
  ['Imperial', (t) => /\bimperial\b/.test(t)],
  ['Pastry / smoothie', (t) => /\b(pastry|smoothie)\b/.test(t)],
  ['Alcoholvrij', (t, p) => (p.abv != null ? p.abv <= 0.5 : /\b(alcoholvrij|non alcoholic|0 0)\b/.test(t))],
  ['Trappist', (t) => /\btrappist\b/.test(t)],
  ['Glutenvrij', (t) => /\b(glutenvrij|gluten free)\b/.test(t)],
];

export function beerTraits(product: ShopProduct): string[] {
  const text = normalizeName(`${product.style ?? ''} ${product.title}`);
  return TRAITS.filter(([, matches]) => matches(text, product)).map(([name]) => name);
}

// Fijnere stijlen; een bier kan er meerdere hebben ("Imperial Pastry Stout").
const SUBSTYLES: [string, RegExp][] = [
  ['New England / Hazy', /\b(new england|hazy|neipa)\b/],
  ['New Zealand', /\b(new zealand|nz)\b/],
  ['West Coast', /\bwest coast\b/],
  ['American', /\bamerican\b/],
  ['Double IPA', /\b(dipa|(double|dubbele|imperial)( \w+)? ipa)\b/],
  ['Triple IPA', /\b(tipa|triple( \w+)? ipa)\b/],
  ['Quadruple IPA', /\b(qipa|quadruple( \w+)? ipa)\b/],
  ['Session', /\bsession\b/],
  ['Cold IPA', /\bcold ipa\b/],
  ['White IPA', /\bwhite( \w+)? ipa\b/],
  ['Black IPA', /\bblack( \w+)? ipa\b/],
  ['Sour IPA', /\bsour( \w+)? ipa\b/],
  ['Milkshake', /\bmilkshake\b/],
  ['Pale Ale', /\b((?<!india )pale ale|apa)\b/],
  ['Imperial Stout', /\b(imperial|russian)( \w+){0,2} stout\b/],
  ['Pastry Stout', /\bpastry( \w+)? stout\b/],
  ['Milk / Sweet Stout', /\b(milk|sweet)( \w+)? stout\b/],
  ['Oatmeal Stout', /\boatmeal( \w+)? stout\b/],
  ['Coffee', /\b(coffee|koffie|espresso)\b/],
  ['Baltic Porter', /\bbaltic porter\b/],
  ['Smoothie / Pastry Sour', /\b(smoothie|pastry sour)\b/],
  ['Fruited Sour', /\bfruit(ed)? sour\b/],
  ['Gose', /\bgose\b/],
  ['Berliner Weisse', /\bberliner\b/],
  ['Lambic / Geuze', /\b(lambic|lambiek|geuze\w*)\b/],
  ['Flanders Red', /\b(flanders|vlaams) red\b/],
  ['American Barleywine', /\bamerican barley ?wine\b/],
  ['English Barleywine', /\benglish barley ?wine\b/],
  ['Pilsner', /\b(pils|pilsner|pilsener)\b/],
  ['Helles', /\bhelles\b/],
  ['Dunkel', /\bdunkel\w*\b/],
  ['Kölsch', /\bkolsch\b/],
  ['Witbier', /\b(witbier|wit|blanche)\b/],
  ['Hefeweizen', /\b(hefeweizen|hefe weizen)\b/],
  ['Bock / Doppelbock', /\b(\w*bock|\w*bok)\b/],
  ['Strong Ale', /\bstrong\b/],
];

export function beerSubstyles(product: ShopProduct): string[] {
  const text = normalizeName(`${product.style ?? ''} ${product.title}`);
  return SUBSTYLES.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

export function alcoholClass(abv: number | null | undefined) {
  if (abv == null) return undefined;
  if (abv <= 0.5) return 'Alcoholvrij (t/m 0,5%)';
  if (abv < 5) return 'Licht (tot 5%)';
  if (abv < 7) return 'Middel (5 – 7%)';
  return abv < 10 ? 'Stevig (7 – 10%)' : 'Zwaar (10% en meer)';
}

const COUNTRIES: Record<string, string> = {
  'verenigde staten': 'Amerika',
  'verenigde staten van amerika': 'Amerika',
  usa: 'Amerika',
  nederlands: 'Nederland',
  'z weden': 'Zweden',
};

export const countryName = (value: string | undefined) => value && (COUNTRIES[value.toLowerCase()] ?? value);
