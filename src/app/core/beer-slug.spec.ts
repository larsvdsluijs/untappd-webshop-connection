import { expect, test } from 'vitest';
import { beerSlug } from './beer-slug';

test('neemt het laatste stuk van de webshoplink', () => {
  expect(beerSlug({ title: 'x', url: 'https://hoptimaal.com/products/unseen-dla-belle' })).toBe('unseen-dla-belle');
  expect(beerSlug({ title: 'x', url: 'https://www.beerdudes.club/bier/off-the-books/' })).toBe('off-the-books');
  expect(beerSlug({ title: 'x', url: 'https://www.bierloods22.nl/nl/a-haunted-carol.html' })).toBe('a-haunted-carol');
  expect(beerSlug({ title: 'Oude Geuze' })).toBe('oude-geuze');
});
