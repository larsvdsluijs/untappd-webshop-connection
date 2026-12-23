import { ShopProduct } from '../core/product';

/** Het deel van het openbare Shopify-bestand /products.json dat we gebruiken. */
export interface ShopifyProduct {
  title: string;
  handle: string;
  vendor: string;
  product_type: string;
  tags: string[];
  body_html: string | null;
  variants: { available: boolean; price: string }[];
  images: { src: string }[];
}

const NOT_BEER = /^(merch|spirits|untappd|beer club.*|statiegeld|fee|gift ?card|biersoorten)$/i;
const PAGE_SIZE = 250;
const MAX_PAGES = 40;

/** De omschrijving als platte tekst, zonder de gegevenstabel die Brother Beer erboven zet. */
function describe(html: string) {
  const lines = html.replace(/<br\s*\/?>|<\/(p|div|li|h\d)>/gi, '$&\n');
  // DOMParser voert niets uit en zet tekens als &amp; weer om.
  const text = new DOMParser().parseFromString(lines, 'text/html').body.textContent ?? '';
  return text
    .replace(/^\s*Oorsprong[\s\S]*?Untappd[^\d]*\d+(?:[.,]\d+)?/i, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n[\n ]*/g, '\n\n')
    .trim();
}

export function toProduct(shopUrl: string, item: ShopifyProduct): ShopProduct | null {
  const variant = item.variants.find((v) => v.available);
  if (!variant || NOT_BEER.test(item.product_type)) return null;

  const body = (item.body_html ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const volume = body.match(/Inhoud[^0-9]{0,20}(\d{2,3})\s*cl/i)?.[1];
  const packaging = [item.product_type, ...item.tags].find((t) => /^(blik|can|fles|bottle)$/i.test(t));
  const abv = body.match(/(?:Alcohol|ABV)[^0-9]{0,40}?(\d{1,2}(?:[.,]\d+)?)\s*%/i)?.[1];
  const country = body.match(/Oorsprong\s*:\s*(.+?)\s*(?:Inhoud|Soort|Percentage|$)/)?.[1];
  const rating = body.match(/Untappd (?:Score|Rating)\s*:?\s*(\d(?:[.,]\d+)?)/i)?.[1];
  const soort = body.match(/Soort\s*:\s*(.+?)\s*(?:Percentage|Alcohol|Untappd)/)?.[1];
  const percentage = abv ?? item.title.match(/(\d{1,2}(?:[.,]\d+)?)\s*%/)?.[1];
  const image = item.images[0]?.src;

  return {
    // Brother Beer zet de stijl achter een streep: "Põhjala Käbi | American IPA".
    title: item.title.split('|')[0].trim(),
    brewery: item.vendor || undefined,
    style: (soort && soort.length < 40 ? soort : undefined) || item.title.split('|')[1]?.trim() || item.tags.find((t) => /ipa|stout|blond|tripel|sour|porter|ale|lager|weizen/i.test(t)),
    abv: percentage ? Number(percentage.replace(',', '.')) : null,
    hint: body.slice(0, 200),
    description: describe(item.body_html ?? '') || undefined,
    country: country && country.length < 30 ? country : undefined,
    rating: rating ? Number(rating.replace(',', '.')) : undefined,
    volume: volume ? Number(volume) : undefined,
    packaging: packaging ? (/blik|can/i.test(packaging) ? 'Blik' : 'Fles') : undefined,
    price: Number(variant.price),
    url: `${shopUrl}/products/${item.handle}`,
    image: image ? `${image}${image.includes('?') ? '&' : '?'}width=160` : undefined,
  };
}

export async function fetchShopify(shopUrl: string, onProgress: (count: number) => void): Promise<ShopProduct[]> {
  const products: ShopProduct[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(`${shopUrl}/products.json?limit=${PAGE_SIZE}&page=${page}`);
    if (!response.ok) throw new Error(`De webshop antwoordde met status ${response.status}.`);
    const batch: ShopifyProduct[] = (await response.json()).products;
    for (const item of batch) {
      const product = toProduct(shopUrl, item);
      if (product) products.push(product);
    }
    onProgress(products.length);
    if (batch.length < PAGE_SIZE) break;
  }
  return products;
}
