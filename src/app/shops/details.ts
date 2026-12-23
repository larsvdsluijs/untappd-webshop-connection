import { ShopProduct } from '../core/product';

export type Details = Partial<Pick<ShopProduct, 'style' | 'country' | 'abv' | 'volume' | 'rating' | 'ratings' | 'untappdId'>>;

/** Vult live producten aan met wat `npm run shops` van de overzichtspagina's haalde. */
export function mergeDetails(products: ShopProduct[], details: Record<string, Details>): ShopProduct[] {
  return products.flatMap((product) => {
    const extra = details[product.url?.split('/products/')[1] ?? ''];
    if (!extra) return [product];
    // Glazen staan tussen de bieren.
    if (/^glas/i.test(extra.style ?? '')) return [];
    const known = Object.fromEntries(
      // Een "stijl" als "8%" is een invoerfout bij de shop.
      Object.entries(extra).filter(([key, value]) => value != null && !(key === 'style' && /^\d/.test(String(value)))),
    );
    return [{ ...product, ...known }];
  });
}
