// Haalt OnderNulPuntVijf (Wix) op en schrijft public/catalogs/ondernulpuntvijf.json.
// Rustig aan: 2 seconden tussen verzoeken. Percentage, land en stijl staan alleen op de productpagina,
// dus de eerste keer duurt ruim een kwartier; daarna alleen nieuwe bieren.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';

const BASE = 'https://www.ondernulpuntvijf.com';
const FILE = 'public/catalogs/ondernulpuntvijf.json';
const PAGE_SIZE = 15;
const NOT_BEER = /pakket|cadeau|gift|\bglas\b|bierglas|kalender|abonnement|kombucha|proeverij|\bboek\b/i;

async function page(path) {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  // Zonder deze taal stuurt de site door naar de Engelse versie.
  const response = await fetch(BASE + path, {
    headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)', 'Accept-Language': 'nl-NL,nl' },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Gestopt op ${path}: status ${response.status}`);
  return parse(await response.text());
}

/** De productlijst zit als JSON in de winkelpagina. */
function listing(root) {
  const data = root?.querySelector('#wix-warmup-data')?.text;
  const find = (value) => {
    if (!value || typeof value !== 'object') return undefined;
    if (value.productsWithMetaData) return value.productsWithMetaData;
    for (const child of Object.values(value)) {
      const found = find(child);
      if (found) return found;
    }
  };
  const result = data && find(JSON.parse(data));
  if (!result) throw new Error('Geen productlijst gevonden. Waarschijnlijk is de site veranderd.');
  return result;
}

// ?page=N toont alles tot en met pagina N, dus twee verzoeken zijn genoeg.
const { totalCount } = listing(await page('/alcoholvrij-bier'));
const { list } = listing(await page(`/alcoholvrij-bier?page=${Math.ceil(totalCount / PAGE_SIZE) + 1}`));
console.log(`${list.length} van ${totalCount} producten`);
// Het totaal op de eerste pagina kan een paar producten achterlopen.
if (list.length < totalCount * 0.95) throw new Error('Niet de hele productlijst ontvangen.');

const previous = await readFile(FILE, 'utf8').then(JSON.parse, () => ({ products: [] }));
const known = new Map(previous.products.filter((p) => p.detailed).map((p) => [p.url, p]));

const products = list
  .filter((item) => item.isInStock && !NOT_BEER.test(item.name))
  .map((item) => {
    const url = `${BASE}/productpagina/${item.urlPart}`;
    // "Brouwerij - Bier"
    const [brewery, ...beer] = item.name.trim().split(/\s+[-–]\s+/);
    return {
      ...known.get(url),
      title: item.name.trim().replace(' - ', ' – '),
      brewery: beer.length ? brewery : undefined,
      price: item.price,
      url,
      image: item.media[0] && `https://static.wixstatic.com/media/${item.media[0].url}/v1/fit/w_160,h_160,q_90/file.webp`,
    };
  });

if (products.length === 0) throw new Error('Niets gevonden. Waarschijnlijk is de site veranderd.');
await mkdir('public/catalogs', { recursive: true });
const save = () => writeFile(FILE, JSON.stringify({ fetchedAt: new Date().toISOString(), products }));
await save();

const todo = products.filter((p) => !p.detailed);
console.log(`Details ophalen van ${todo.length} bieren.`);
for (const [index, product] of todo.entries()) {
  const root = await page(product.url.slice(BASE.length));
  if (root) {
    const description = root
      .querySelectorAll('script[type="application/ld+json"]')
      .map((script) => JSON.parse(script.text))
      .find((data) => data['@type'] === 'Product')?.description;
    for (const element of root.querySelectorAll('script, style')) element.remove();
    const text = root.structuredText;
    const abv = text.match(/(\d{1,2}(?:[.,]\d+)?)\s*%\s*ABV/i)?.[1];
    Object.assign(product, {
      abv: abv ? Number(abv.replace(',', '.')) : null,
      // Vlag gevolgd door het land: "🇳🇱Nederland"
      country: text.match(/\p{Regional_Indicator}{2}\s*([^\n]+)/u)?.[1].trim(),
      // "Meer IPA bieren?" boven de vergelijkbare bieren
      style: text.match(/Meer ([^\n?]+?) bieren\?/)?.[1].trim(),
      hint: description?.replace(/\s+/g, ' ').slice(0, 200),
      description: description?.trim(),
      detailed: true,
    });
  }
  if (index % 50 === 49 || index === todo.length - 1) {
    await save();
    console.log(`${index + 1} van ${todo.length}`);
  }
}
console.log(`Klaar: ${products.length} bieren.`);
