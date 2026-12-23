import { Catalog } from './shops';

const NAME = 'bier.assortimenten';
export const MAX_AGE_MS = 10 * 60 * 1000;

/**
 * Bewaart een opgehaald assortiment 10 minuten in de browser. Niet in localStorage: daar is het te groot voor.
 * Werkt de opslag niet (bijvoorbeeld zonder https), dan halen we gewoon opnieuw op.
 */
export async function cachedCatalog(shopId: string, load: () => Promise<Catalog>): Promise<Catalog> {
  const key = `/${NAME}/${shopId}`;
  const cache = await globalThis.caches?.open(NAME).catch(() => undefined);
  const hit = await cache?.match(key).catch(() => undefined);
  if (hit) {
    const { storedAt, catalog } = await hit.json();
    if (Date.now() - storedAt < MAX_AGE_MS) return catalog;
  }
  const catalog = await load();
  // Niet wachten: tonen gaat voor bewaren, en mislukt het bewaren dan is dat niet erg.
  cache?.put(key, new Response(JSON.stringify({ storedAt: Date.now(), catalog }))).catch(() => undefined);
  return catalog;
}
