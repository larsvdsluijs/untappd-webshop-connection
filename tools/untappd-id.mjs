/** Het Untappd-nummer uit de link op een productpagina, of null. Bij meerdere nummers gokken we niet. */
export function untappdId(root) {
  const ids = root
    .querySelectorAll('a[href*="untappd.com/"]')
    .map((a) => a.getAttribute('href').match(/untappd\.com\/(?:b\/[^/?#]+\/|beer\/)(\d+)/)?.[1])
    .filter(Boolean);
  const unique = [...new Set(ids)];
  return unique.length === 1 ? Number(unique[0]) : null;
}
