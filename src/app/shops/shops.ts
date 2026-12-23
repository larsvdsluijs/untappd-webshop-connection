import { ShopProduct } from '../core/product';

export interface Shop {
  id: string;
  name: string;
  /** 'shopify' wordt live opgehaald; 'bestand' is vooraf gemaakt met `npm run shops`. */
  source: { type: 'shopify'; url: string; details?: string } | { type: 'bestand'; path: string };
}

export const SHOPS: Shop[] = [
  { id: 'hoptimaal', name: 'Hoptimaal', source: { type: 'shopify', url: 'https://hoptimaal.com', details: 'catalogs/hoptimaal-details.json' } },
  { id: 'brother-beer', name: 'Brother Beer', source: { type: 'shopify', url: 'https://www.brother-beer.nl' } },
  { id: 'misterhop', name: 'Mister Hop', source: { type: 'bestand', path: 'catalogs/misterhop.json' } },
  { id: 'beerdudes', name: 'Beer Dudes', source: { type: 'bestand', path: 'catalogs/beerdudes.json' } },
  { id: 'bierliefhebber', name: 'De Bierliefhebber', source: { type: 'bestand', path: 'catalogs/bierliefhebber.json' } },
  { id: 'bierbink', name: 'Bierbink', source: { type: 'bestand', path: 'catalogs/bierbink.json' } },
  { id: 'bierloods22', name: 'Bierloods22', source: { type: 'bestand', path: 'catalogs/bierloods22.json' } },
  { id: 'ondernulpuntvijf', name: 'OnderNulPuntVijf', source: { type: 'bestand', path: 'catalogs/ondernulpuntvijf.json' } },
];

export interface Catalog {
  products: ShopProduct[];
  fetchedAt: string;
}
