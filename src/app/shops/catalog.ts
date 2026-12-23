import { mergeDetails } from './details';
import { fetchShopify } from './shopify';
import { Catalog, Shop } from './shops';

export async function fetchCatalog(shop: Shop, onProgress: (count: number) => void): Promise<Catalog> {
  if (shop.source.type === 'shopify') {
    let products = await fetchShopify(shop.source.url, onProgress);
    if (shop.source.details) {
      const extra = await fetch(shop.source.details);
      // Zonder dit bestand werkt de shop ook, met minder filtergegevens.
      if (extra.ok && extra.headers.get('content-type')?.includes('json')) {
        products = mergeDetails(products, (await extra.json()).details);
      }
    }
    return { products, fetchedAt: new Date().toISOString() };
  }
  const response = await fetch(shop.source.path);
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) {
    throw new Error(`Nog geen assortiment van ${shop.name}. Voer eerst "npm run shops" uit.`);
  }
  return response.json();
}
