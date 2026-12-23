import { expect, test } from 'vitest';
import { toggleFavorite } from './favorites';

test('voegt een favoriet toe en haalt hem weer weg', () => {
  const beer = { title: 'Zatte', url: 'https://shop.example/products/zatte' };
  const added = toggleFavorite([], 'Shop', beer);
  expect(added).toEqual([{ shop: 'Shop', product: beer }]);
  // Zelfde product met een nieuwe prijs telt als dezelfde favoriet.
  expect(toggleFavorite(added, 'Shop', { ...beer, price: 3 })).toEqual([]);
});
