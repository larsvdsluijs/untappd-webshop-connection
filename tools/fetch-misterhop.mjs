// Haalt het bieraanbod van Mister Hop op en schrijft het naar public/catalogs/misterhop.json.
// Rustig aan: één pagina per 2 seconden, en stoppen zodra de site weigert.
import { mkdir } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { writeWithDetails } from './descriptions.mjs';

const BASE = 'https://www.misterhop.com';
const MAX_PAGES = 100;
const products = new Map();
let breweries = [];

/** "Brouwerij De Molen" en "De Molen Brewing Co." worden allebei "molen". */
const core = (value) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/\b(brouwerij|brewery|brewing|brasserie|brauerei|browar|craft|beer|bier|company|co|de|the)\b/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** De brouwerij waarmee de titel begint; de langste naam wint. */
function breweryOf(title) {
  const start = `${core(title)} `;
  return breweries.find((b) => start.startsWith(`${b.key} `))?.name;
}

for (let page = 1; page <= MAX_PAGES; page++) {
  const response = await fetch(`${BASE}/bieren?page=${page}`, {
    headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' },
  });
  if (!response.ok) throw new Error(`Gestopt op pagina ${page}: status ${response.status}`);
  const root = parse(await response.text());

  if (page === 1) {
    breweries = root
      .querySelectorAll('#filters_brewery option')
      .filter((option) => option.getAttribute('value'))
      .map((option) => ({ name: option.text.trim(), key: core(option.text) }))
      .filter((b) => b.key)
      .sort((a, b) => b.key.length - a.key.length);
    console.log(`${breweries.length} brouwerijen in de lijst`);
  }

  let added = 0;
  for (const card of root.querySelectorAll('.product-preview')) {
    const link = card.querySelector('a.product-preview-image');
    const title = link?.getAttribute('data-name')?.trim();
    const href = link?.getAttribute('href');
    if (!title || !href?.startsWith('/products/') || products.has(href)) continue;

    const detail = card.querySelector('.product-preview-name small')?.text.trim() ?? '';
    const abv = detail.match(/(\d{1,2}(?:[.,]\d+)?)\s*%/)?.[1];
    products.set(href, {
      title,
      brewery: breweryOf(title),
      volume: Number(link.getAttribute('data-variant')) || undefined,
      style: detail.replace(/\s*\d{1,2}(?:[.,]\d+)?\s*%.*/, '') || undefined,
      abv: abv ? Number(abv.replace(',', '.')) : null,
      price: Number(link.getAttribute('data-price')) || null,
      url: BASE + href,
      image: card.querySelector('img')?.getAttribute('src'),
    });
    added++;
  }
  console.log(`pagina ${page}: ${added} bieren (totaal ${products.size})`);
  if (added === 0) break;
  await new Promise((resolve) => setTimeout(resolve, 2000));
}

if (products.size === 0) throw new Error('Niets gevonden. Waarschijnlijk is de opmaak van de site veranderd.');
await mkdir('public/catalogs', { recursive: true });
await writeWithDetails('public/catalogs/misterhop.json', [...products.values()], ['description'], (root) => ({
  description: root.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '',
}));
console.log(`Klaar: ${products.size} bieren.`);
