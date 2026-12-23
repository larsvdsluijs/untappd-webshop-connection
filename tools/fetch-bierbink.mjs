// Haalt Bierbink op van de overzichtspagina's en schrijft public/catalogs/bierbink.json.
// Rustig aan: één pagina per 2 seconden, en stoppen zodra de site weigert.
import { mkdir } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { writeWithDetails } from './descriptions.mjs';
import { untappdId } from './untappd-id.mjs';

const BASE = 'https://bierbink.nl';
const MAX_PAGES = 100;

async function page(path) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const response = await fetch(BASE + path, { headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' } });
  if (!response.ok) throw new Error(`Gestopt op ${path}: status ${response.status}`);
  return parse(await response.text());
}

/** Alle productkaarten van een overzicht, over alle pagina's. */
async function listing(path) {
  const cards = new Map();
  for (let number = 1; number <= MAX_PAGES; number++) {
    const root = await page(`${path}?p=${number}`);
    const before = cards.size;
    for (const card of root.querySelectorAll('.product-box')) {
      const href = card.querySelector('a.product-name')?.getAttribute('href');
      if (href) cards.set(href, card);
    }
    if (cards.size === before) return { cards, root };
    console.log(`${path} pagina ${number}: totaal ${cards.size}`);
  }
  return { cards };
}

const text = (card, selector) => card.querySelector(selector)?.text.replace(/\s+/g, ' ').trim() || undefined;
const number = (value) => (value ? Number(value.replace(',', '.')) : undefined);

const { cards } = await listing('/bieren');

// Het land staat niet op de kaart, maar wel in de overzichten per herkomst.
const countries = new Map();
const links = (await page('/bieren')).querySelectorAll('a[href*="/bieren/herkomst/"]').map((a) => a.getAttribute('href'));
for (const link of new Set(links)) {
  const path = link.replace(BASE, '');
  const name = path.split('/').pop().replace(/(^|-)\p{L}/gu, (letter) => letter.toUpperCase()).replace('Belgie', 'België').replace('Italie', 'Italië').replace('Roemenie', 'Roemenië').replace('Oekraine', 'Oekraïne');
  for (const href of (await listing(path)).cards.keys()) countries.set(href, name);
}

const products = [...cards].flatMap(([url, card]) => {
  const title = text(card, 'a.product-name');
  const brewery = text(card, '.product-manufacturer-name');
  if (!brewery || /pakket|cadeau|giftbox|\bglas\b/i.test(title)) return [];
  // "Bock · 6,5% · 33 cl"
  const specs = (text(card, '.properties-value') ?? '').split('·').map((part) => part.trim());
  return {
    title: `${brewery} ${title}`,
    brewery,
    style: specs[0] || undefined,
    country: countries.get(url),
    abv: number(specs.join(' ').match(/(\d{1,2}(?:,\d+)?)\s*%/)?.[1]) ?? null,
    volume: number(specs.join(' ').match(/(\d{2,3}(?:,\d)?)\s*cl/)?.[1]),
    rating: number(text(card, '.product-rating strong')),
    price: number(text(card, '.product-price')?.match(/\d+,\d{2}/)?.[0]) ?? null,
    url,
    image: card.querySelector('img.product-image')?.getAttribute('src'),
  };
});

if (products.length === 0) throw new Error('Niets gevonden. Waarschijnlijk is de opmaak van de site veranderd.');
await mkdir('public/catalogs', { recursive: true });
await writeWithDetails('public/catalogs/bierbink.json', products, ['description', 'untappdId'], (root) => ({
  untappdId: untappdId(root),
  description:
    (root.querySelector('.product-about-main') ?? root.querySelector('.product-detail-description-text'))?.structuredText
      .replace(/^\s*Over dit bier\s*/i, '')
      .trim()
      .replace(/\n+/g, '\n\n') ?? '',
}));
console.log(`Klaar: ${products.length} bieren.`);
