import { expect, test } from 'vitest';
import { matchProducts, Person, toResult } from './compare';

const me: Person = { name: 'Ik', me: true, importedAt: '', beers: [{ bid: 1, name: 'Zatte', brewery: "Brouwerij 't Voorbeeld", abv: 8 }] };
const status = (title: string, strict: boolean, extra = {}, answers = {}) =>
  toResult(matchProducts([{ title, abv: 8, ...extra }], [me])[0], answers, strict).status;

test('streng controleren twijfelt bij een bekende brouwerij, behalve met een Untappd-nummer', () => {
  expect(status('Voorbeeld Natte', false)).toBe('new');
  expect(status('Voorbeeld Natte', true)).toBe('check');
  expect(status('Voorbeeld Natte', true, { untappdId: 2 })).toBe('new');
  expect(status('Onbekend Natte', true)).toBe('new');
  expect(status('Voorbeeld Natte', true, {}, { 'voorbeeld natte|streng': true })).toBe('drunk');
  expect(status('Voorbeeld Natte', true, {}, { 'voorbeeld natte|streng': false })).toBe('new');
});
