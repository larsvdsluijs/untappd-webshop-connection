import { expect, test } from 'vitest';
import { Result } from './compare';
import { activeCount, applyFilters, NO_FILTERS, substylesWithin } from './filters';
import { alcoholClass, beerSubstyles, beerTraits, beerType } from './styles';

const result = (title: string, over: Partial<Result> & { abv?: number; price?: number } = {}): Result => ({
  product: { title, abv: over.abv, price: over.price },
  status: 'new',
  friends: [],
  confirmed: false,
  answerKey: '',
  searchText: title.toLowerCase(),
  type: beerType({ title }),
  traits: beerTraits({ title, abv: over.abv }),
  substyles: beerSubstyles({ title }),
  alcohol: alcoholClass(over.abv),
  ...over,
});

const list = [
  result('Hazy DIPA', { abv: 8, price: 6, friends: ['Sam'] }),
  result('Bourbon BA Imperial Stout', { abv: 13, price: 12, status: 'drunk' }),
  result('Onbekend Blond'),
];
const titles = (f: Partial<typeof NO_FILTERS>) => applyFilters(list, { ...NO_FILTERS, ...f }, 1).map((r) => r.product.title);

test('bepaalt soort en kenmerken', () => {
  expect(list.map((r) => r.type)).toEqual(['IPA', 'Stout', 'Blond']);
  expect(list[0].substyles).toEqual(['New England / Hazy', 'Double IPA']);
  expect(list[1].traits).toEqual(['Barrel aged', 'Imperial']);
  expect(beerType({ title: 'Iets', style: 'Zuurbier' })).toBe('Sour');
  expect(beerType({ title: 'Iets', hint: 'Een volle tripel' })).toBe('Tripel');
});

test('combineert filters', () => {
  expect(titles({ types: ['IPA', 'Stout'], status: 'new', friends: 'some' })).toEqual(['Hazy DIPA']);
  expect(titles({ perFriend: { Sam: 'yes' } })).toEqual(['Hazy DIPA']);
  expect(titles({ friends: 'none', abvMin: 10 })).toEqual(['Bourbon BA Imperial Stout']);
});

test('sorteert met onbekende waarden achteraan', () => {
  expect(titles({ sort: 'price-down' })).toEqual(['Bourbon BA Imperial Stout', 'Hazy DIPA', 'Onbekend Blond']);
});

test('telt actieve filters', () => {
  expect(activeCount(NO_FILTERS)).toBe(0);
  expect(activeCount({ ...NO_FILTERS, types: ['IPA'], abvMax: 7, status: 'new' })).toBe(3);
});

test('filtert op stijl, alcoholklasse en score', () => {
  expect(titles({ substyles: ['Double IPA', 'Imperial Stout'] })).toEqual(['Hazy DIPA', 'Bourbon BA Imperial Stout']);
  expect(titles({ alcohol: ['Zwaar (10% en meer)'] })).toEqual(['Bourbon BA Imperial Stout']);
  expect(titles({ ratingMin: 4 })).toEqual([]);
});

test('filtert per vriend, ook op allebei of geen van beiden', () => {
  const both = [result('Samen', { status: 'drunk', friends: ['Sam'] }), result('Alleen ik', { status: 'drunk' }), ...list];
  const pick = (choice: 'yes' | 'no' | 'both' | 'neither') =>
    applyFilters(both, { ...NO_FILTERS, perFriend: { Sam: choice } }, 1).map((r) => r.product.title);
  expect(pick('yes')).toEqual(['Samen', 'Hazy DIPA']);
  expect(pick('no')).toEqual(['Alleen ik', 'Bourbon BA Imperial Stout', 'Onbekend Blond']);
  expect(pick('both')).toEqual(['Samen']);
  expect(pick('neither')).toEqual(['Onbekend Blond']);
});

test('toont alleen stijlen die bij de gekozen biersoort horen', () => {
  const mixed = [result('Hazy IPA'), result('Oude Geuze Lambic')];
  expect(substylesWithin(mixed, ['IPA'])).toEqual(['New England / Hazy']);
  expect(substylesWithin(mixed, [])).toEqual(['New England / Hazy', 'Lambic / Geuze']);
  expect(beerSubstyles({ title: 'India Pale Ale' })).toEqual([]);
});
