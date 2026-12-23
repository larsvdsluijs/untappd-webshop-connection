import { parse } from "csv-parse/browser/esm/sync";

export type ExportCheckIn = {
  checkinId: string;
  bid: number;
  beerName: string;
  breweryId: number;
  breweryName: string;
  style: string | null;
  abv: number | null;
  rating: number | null;
  globalRating: number | null;
  checkedInAt: Date | null;
};

const REQUIRED = ["checkin_id", "bid", "beer_name", "brewery_id", "brewery_name"];

export class ExportError extends Error {}

const text = (value: string | undefined, max = 191) => (value ?? "").trim().slice(0, max);

function id(value: string | undefined) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : null;
}

function decimal(value: string | undefined, min: number, max: number) {
  if (!value?.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}

/** Untappd levert "JJJJ-MM-DD uu:mm:ss"; we lezen dat als UTC. */
function date(value: string | undefined) {
  if (!value?.trim()) return null;
  const d = new Date(`${value.trim().replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseExport(content: string): { checkIns: ExportCheckIn[]; skipped: number } {
  let rows: Record<string, string>[];
  try {
    rows = parse(content, { bom: true, columns: true, skip_empty_lines: true });
  } catch {
    throw new ExportError("Dit bestand is geen leesbare CSV.");
  }
  if (rows.length === 0) throw new ExportError("Het bestand bevat geen check-ins.");

  const missing = REQUIRED.filter((column) => !(column in rows[0]));
  if (missing.length) {
    throw new ExportError(`Dit lijkt geen Untappd-check-inexport. Ontbrekende kolommen: ${missing.join(", ")}.`);
  }

  const checkIns: ExportCheckIn[] = [];
  let skipped = 0;
  for (const row of rows) {
    const bid = id(row.bid);
    const breweryId = id(row.brewery_id);
    const checkinId = text(row.checkin_id);
    const beerName = text(row.beer_name);
    const breweryName = text(row.brewery_name);
    if (!bid || !breweryId || !checkinId || !beerName || !breweryName) {
      skipped++;
      continue;
    }
    checkIns.push({
      checkinId,
      bid,
      beerName,
      breweryId,
      breweryName,
      style: text(row.beer_type) || null,
      abv: decimal(row.beer_abv, 0, 99.99),
      // 0 betekent "niet beoordeeld"
      rating: decimal(row.rating_score, 0.25, 5),
      globalRating: decimal(row.global_weighted_rating_score, 0.01, 5),
      checkedInAt: date(row.created_at),
    });
  }
  return { checkIns, skipped };
}
