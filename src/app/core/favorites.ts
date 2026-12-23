import { ShopProduct } from './product';

export interface Favorite {
  shop: string;
  product: ShopProduct;
}

export const favoriteKey = (product: ShopProduct) => product.url ?? product.title;

export function toggleFavorite(list: Favorite[], shop: string, product: ShopProduct): Favorite[] {
  const key = favoriteKey(product);
  const without = list.filter((f) => favoriteKey(f.product) !== key);
  if (without.length < list.length) return without;
  return [...list, { shop, product }];
}
