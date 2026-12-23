import { expect, test } from 'vitest';
import { ShopifyProduct, toProduct } from './shopify';

const item: ShopifyProduct = {
  title: 'Põhjala Käbi | American IPA',
  handle: 'pohjala-kabi',
  vendor: 'Põhjala',
  product_type: 'IPA',
  tags: [],
  body_html: '<p>Percentage Alcohol: <span>6,4%</span> Untappd Score: 3.65</p>',
  variants: [{ available: true, price: '4.50' }],
  images: [{ src: 'https://cdn.example/a.png?v=1' }],
};

test('zet een Shopify-product om', () => {
  expect(toProduct('https://shop.example', item)).toMatchObject({
    title: 'Põhjala Käbi',
    brewery: 'Põhjala',
    style: 'American IPA',
    abv: 6.4,
    price: 4.5,
    url: 'https://shop.example/products/pohjala-kabi',
  });
});

test('slaat uitverkochte producten en niet-bier over', () => {
  expect(toProduct('x', { ...item, variants: [{ available: false, price: '1' }] })).toBeNull();
  expect(toProduct('x', { ...item, product_type: 'Merch' })).toBeNull();
});
