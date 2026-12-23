// Haalt per bier stijl, land, percentage, inhoud en Untappd-score op uit het overzicht van Hoptimaal.
// Voorraad en prijs komen live uit /products.json; dit bestand vult die gegevens aan.
// Alleen gewone overzichtspagina's (geen filter-URL's), één per 2 seconden. Het Untappd-nummer staat
// op de productpagina; die halen we één keer per bier op.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { untappdId } from './untappd-id.mjs';

const BASE = 'https://hoptimaal.com/collections/speciaalbier-kopen';
const MAX_PAGES = 60;
const details = {};

const number = (text) => {
  const match = text?.match(/\d+(?:[.,]\d+)?/);
  return match ? Number(match[0].replace(',', '.')) : undefined;
};

for (let page = 1; page <= MAX_PAGES; page++) {
  const response = await fetch(`${BASE}?page=${page}`, { headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' } });
  if (!response.ok) throw new Error(`Gestopt op pagina ${page}: status ${response.status}`);
  const root = parse(await response.text());

  let added = 0;
  for (const card of root.querySelectorAll('.product-item')) {
    const handle = card.getAttribute('data-url')?.match(/\/products\/([^?#]+)/)?.[1];
    if (!handle || details[handle]) continue;

    const chips = card.querySelectorAll('.hk__chip').map((chip) => ({ text: chip.text.trim(), style: chip.classList.contains('hk__chip--stijl') }));
    const rest = chips.filter((c) => !c.style).map((c) => c.text);
    details[handle] = {
      style: chips.find((c) => c.style)?.text,
      country: rest.find((t) => !/\d/.test(t)),
      abv: number(rest.find((t) => t.endsWith('%'))),
      volume: number(rest.find((t) => /\bcl$/.test(t))),
      rating: number(card.querySelector('.hk-ut strong')?.text),
      ratings: Number(card.querySelector('.hk-ut__n')?.text.replace(/\D/g, '')) || undefined,
    };
    added++;
  }
  console.log(`pagina ${page}: ${added} bieren (totaal ${Object.keys(details).length})`);
  if (added === 0) break;
  await new Promise((resolve) => setTimeout(resolve, 2000));
}

const total = Object.keys(details).length;
if (!Object.values(details).some((d) => d.style)) throw new Error('Geen stijlen gevonden. Waarschijnlijk is de opmaak van de site veranderd.');
const FILE = 'public/catalogs/hoptimaal-details.json';
await mkdir('public/catalogs', { recursive: true });
const previous = await readFile(FILE, 'utf8').then(JSON.parse, () => ({ details: {} }));
for (const [handle, detail] of Object.entries(details)) detail.untappdId = previous.details[handle]?.untappdId;
const save = () => writeFile(FILE, JSON.stringify({ fetchedAt: new Date().toISOString(), details }));
await save();

const todo = Object.keys(details).filter((handle) => details[handle].untappdId === undefined);
console.log(`Productpagina's ophalen van ${todo.length} bieren.`);
for (const [index, handle] of todo.entries()) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  const response = await fetch(`https://hoptimaal.com/products/${handle}`, { headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' } });
  if (!response.ok && response.status !== 404) throw new Error(`Gestopt op ${handle}: status ${response.status}`);
  details[handle].untappdId = response.ok ? untappdId(parse(await response.text())) : null;
  if (index % 50 === 49 || index === todo.length - 1) {
    await save();
    console.log(`${index + 1} van ${todo.length}`);
  }
}
console.log(`Klaar: ${total} bieren.`);
