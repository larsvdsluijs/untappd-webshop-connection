// Haalt Bierloods22 op en schrijft public/catalogs/bierloods22.json.
// Hun robots.txt vraagt 2 seconden tussen verzoeken. Percentage, land en inhoud staan alleen op de
// productpagina, dus de eerste keer duurt ruim een half uur; daarna alleen nieuwe bieren.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://www.bierloods22.nl/nl/';
const FILE = 'public/catalogs/bierloods22.json';
const MAX_PAGES = 60;

async function json(path) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const response = await fetch(BASE + path, { headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Gestopt op ${path}: status ${response.status}`);
  return response.json();
}

const number = (value) => (value ? Number(value.replace(',', '.')) : undefined);

const listed = [];
for (let page = 1; page <= MAX_PAGES; page++) {
  const { collection } = await json(`alle-bieren/page${page}.html?format=json&limit=100`);
  listed.push(...Object.values(collection.products));
  console.log(`pagina ${page} van ${collection.pages}: ${listed.length} producten`);
  if (page >= collection.pages) break;
}

const previous = await readFile(FILE, 'utf8').then(JSON.parse, () => ({ products: [] }));
const known = new Map(previous.products.filter((p) => p.detailed).map((p) => [p.url, p]));

const products = listed
  .filter((item) => item.available && item.brand && !/pakket|cadeau|giftbox|\bglas\b/i.test(item.title))
  .map((item) => {
    const url = BASE + item.url;
    const [style, rating] = item.description.split('| Untappd:');
    return {
      ...known.get(url),
      // "Brouwerij - Bier"
      title: item.title.replace(' - ', ' – '),
      brewery: item.brand.title,
      style: known.get(url)?.style ?? (style.trim() || undefined),
      abv: known.get(url)?.abv ?? null,
      rating: number(rating?.trim()) || undefined,
      price: item.price.price_incl,
      url,
      image: `https://cdn.webshopapp.com/shops/312703/files/${item.image}/168x168x2/image.jpg`,
    };
  });

if (products.length === 0) throw new Error('Niets gevonden. Waarschijnlijk is de site veranderd.');
await mkdir('public/catalogs', { recursive: true });
const save = () => writeFile(FILE, JSON.stringify({ fetchedAt: new Date().toISOString(), products }));
await save();

const todo = products.filter((p) => !p.detailed);
console.log(`Details ophalen van ${todo.length} bieren.`);
for (const [index, product] of todo.entries()) {
  const detail = await json(`${product.url.slice(BASE.length)}?format=json`);
  const specs = Object.fromEntries(Object.values(detail?.product.specs || {}).map((s) => [s.title.replace(':', '').trim(), s.value]));
  Object.assign(product, {
    style: specs['Stijl'] || product.style,
    country: specs['Land'],
    abv: number(specs['ABV']?.match(/\d{1,2}(?:[.,]\d+)?/)?.[0]) ?? null,
    volume: number(specs['Inhoud']?.match(/\d{2,3}(?:[.,]\d)?/)?.[0]),
    detailed: true,
  });
  if (index % 50 === 49 || index === todo.length - 1) {
    await save();
    console.log(`${index + 1} van ${todo.length}`);
  }
}
console.log(`Klaar: ${products.length} bieren.`);
