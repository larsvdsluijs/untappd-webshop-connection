// Sommige gegevens staan alleen op de productpagina. Die halen we één keer per bier op
// (één per 2 seconden); daarna komen ze uit het vorige bestand.
import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';

/**
 * Schrijft het assortiment naar `file`, aangevuld met wat `extract` op de productpagina vindt.
 * `fields` zijn de namen die `extract` teruggeeft; ontbreekt er een, dan halen we de pagina op.
 */
export async function writeWithDetails(file, products, fields, extract) {
  const previous = await readFile(file, 'utf8').then(JSON.parse, () => ({ products: [] }));
  const known = new Map(previous.products.map((p) => [p.url, p]));
  for (const product of products) {
    for (const field of fields) product[field] = known.get(product.url)?.[field] ?? (known.get(product.url)?.[field] === null ? null : product[field]);
  }
  const save = () => writeFile(file, JSON.stringify({ fetchedAt: new Date().toISOString(), products }));
  await save();

  // Leeg of null betekent: al gekeken, niets gevonden.
  const todo = products.filter((p) => fields.some((field) => p[field] === undefined));
  console.log(`Productpagina's ophalen van ${todo.length} bieren.`);
  for (const [index, product] of todo.entries()) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const response = await fetch(product.url, { headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' } });
    if (!response.ok && response.status !== 404) throw new Error(`Gestopt op ${product.url}: status ${response.status}`);
    // Een verdwenen pagina levert lege waarden op, zodat we niet blijven proberen.
    Object.assign(product, extract(parse(response.ok ? await response.text() : '')));
    if (index % 50 === 49 || index === todo.length - 1) {
      await save();
      console.log(`${index + 1} van ${todo.length}`);
    }
  }
}
