import { normalizeName } from './normalize';
import { ShopProduct } from './product';

/** Het bier in de route: het laatste stuk van de link in de webshop, dat daar uniek is. */
export function beerSlug(product: ShopProduct) {
  const last = product.url?.split(/[?#]/)[0].split('/').filter(Boolean).pop();
  return last?.replace(/\.html$/, '') ?? normalizeName(product.title).replaceAll(' ', '-');
}
