// De beschrijving staat bij sommige shops alleen op de productpagina. Die halen we één keer per bier op
// (één per 2 seconden); daarna komt hij uit het vorige bestand.
import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';

/** Schrijft het assortiment naar `file`, aangevuld met wat `extract` op de productpagina vindt. */
export async function writeWithDescriptions(file, products, extract) {
  const previous = await readFile(file, 'utf8').then(JSON.parse, () => ({ products: [] }));
  const known = new Map(previous.products.map((p) => [p.url, p.description]));
  for (const product of products) product.description = known.get(product.url);
  const save = () => writeFile(file, JSON.stringify({ fetchedAt: new Date().toISOString(), products }));
  await save();

  // Een lege tekst betekent: al gekeken, niets gevonden.
  const todo = products.filter((p) => p.description === undefined);
  console.log(`Beschrijvingen ophalen van ${todo.length} bieren.`);
  for (const [index, product] of todo.entries()) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const response = await fetch(product.url, { headers: { 'User-Agent': 'bier-assistent/1.0 (persoonlijk gebruik)' } });
    if (response.ok) product.description = extract(parse(await response.text()));
    else if (response.status === 404) product.description = '';
    else throw new Error(`Gestopt op ${product.url}: status ${response.status}`);
    if (index % 50 === 49 || index === todo.length - 1) {
      await save();
      console.log(`${index + 1} van ${todo.length}`);
    }
  }
}
