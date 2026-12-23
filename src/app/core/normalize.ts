/** Kleine letters, zonder accenten en leestekens; letters uit andere alfabetten blijven staan. */
export function normalizeName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    // Untappd schrijft "Weißbier", de meeste shops "Weissbier".
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
