// Haalt Beer Dudes en De Bierliefhebber op via de openbare productlijst van WooCommerce
// en schrijft ze naar public/catalogs/. Rustig aan: één pagina per 2 seconden.
import { mkdir, writeFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { writeWithDetails } from './descriptions.mjs';
import { untappdId } from './untappd-id.mjs';

const SHOPS = [
  { id: 'beerdudes', url: 'https://www.beerdudes.club' },
  // Alleen deze shop linkt op de productpagina naar Untappd.
  { id: 'bierliefhebber', url: 'https://debierliefhebber.nl', untappd: true },
];
const PAGE_SIZE = 100;
const MAX_PAGES = 40;

const text = (html) => parse(html ?? '').text.replace(/\s+/g, ' ').trim();
/** Met regeleinden, en zonder het blokje met gegevens onderaan. */
const paragraphs = (html) =>
  parse(html ?? '').structuredText.split(/\bDetails\s+Inhoud:/i)[0].trim().replace(/\n+/g, '\n\n') || undefined;
/** De eerste waarde van het kenmerk waarvan de naam zo begint ("Brouwer" of "Brouwerij ->"). */
const term = (item, name) => text(item.attributes.find((a) => a.name.startsWith(name))?.terms[0]?.name) || undefined;
const number = (value) => (value ? Number(value.replace(',', '.')) : null);

function toProduct(item) {
  const brewery = term(item, 'Brouwer');
  const title = text(item.name).replace(/\s*\(canned:[^)]*\)/i, '');
  // Pakketten, glazen en cadeaubonnen hebben geen brouwerij of zijn geen los bier.
  if (!brewery || !item.is_in_stock || /pakket|cadeau|giftbox|\bglas\b/i.test(title)) return null;

  const body = text(`${item.short_description} ${item.description}`);
  const abv = body.match(/ABV[^0-9]{0,30}(\d{1,2}(?:[.,]\d+)?)\s*%/i)?.[1] ?? body.match(/(\d{1,2}(?:[.,]\d+)?)\s*%/)?.[1];
  const volume = body.match(/Inhoud:\s*(\d{2,3}(?:[.,]\d)?)\s*cl/i)?.[1] ?? body.match(/\b(\d{2}(?:[.,]\d)?)\s*cl\b/i)?.[1];
  const style = body.match(/Bierstijl:\s*(.+?)\s*ABV/i)?.[1] ?? term(item, 'Biersoort');
  return {
    title,
    brewery,
    style: style && style !== 'N/A' && style.length < 40 ? style : undefined,
    country: term(item, 'Land'),
    abv: number(abv),
    volume: number(volume) ?? undefined,
    hint: body.slice(0, 200),
    description: paragraphs(item.description || item.short_description),
    price: Number(item.prices.price) / 10 ** item.prices.currency_minor_unit || null,
    url: item.permalink,
    image: item.images[0]?.thumbnail || item.images[0]?.src,
  };
}

await mkdir('public/catalogs', { recursive: true });
for (const shop of SHOPS) {
  const products = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(`${shop.url}/wp-json/wc/store/v1/products?stock_status=instock&per_page=${PAGE_SIZE}&page=${page}`, {
      headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' },
    });
    if (!response.ok) throw new Error(`${shop.id}: gestopt op pagina ${page}, status ${response.status}`);
    const batch = await response.json();
    products.push(...batch.map(toProduct).filter(Boolean));
    console.log(`${shop.id} pagina ${page}: ${products.length} bieren`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    if (batch.length < PAGE_SIZE) break;
  }
  if (products.length === 0) throw new Error(`${shop.id}: niets gevonden. Waarschijnlijk is de site veranderd.`);
  const file = `public/catalogs/${shop.id}.json`;
  if (shop.untappd) await writeWithDetails(file, products, ['untappdId'], (root) => ({ untappdId: untappdId(root) }));
  else await writeFile(file, JSON.stringify({ fetchedAt: new Date().toISOString(), products }));
}
