import { expect, test } from "vitest";
import { ExportError, parseExport } from "./parse-export";

const header = "beer_name,brewery_name,beer_type,beer_abv,rating_score,created_at,checkin_id,bid,brewery_id,global_weighted_rating_score";

test("leest een regel met BOM, komma's en aanhalingstekens", () => {
  const { checkIns, skipped } = parseExport(`\uFEFF${header}\n"Tripel, ""Extra""",Brouwerij Test,Tripel,8.5,3.75,2024-01-02 20:00:00,10,20,30,3.6\n`);
  expect(skipped).toBe(0);
  expect(checkIns[0].beerName).toBe('Tripel, "Extra"');
  expect(checkIns[0].abv).toBe(8.5);
  expect(checkIns[0].checkedInAt?.toISOString()).toBe("2024-01-02T20:00:00.000Z");
});

test("lege of ongeldige waarden worden null of overgeslagen", () => {
  const { checkIns, skipped } = parseExport(`${header}\nA,B,,,0,,1,2,3,\n,B,,,,,4,5,6,\n`);
  expect(skipped).toBe(1);
  expect([checkIns[0].abv, checkIns[0].rating, checkIns[0].checkedInAt, checkIns[0].style]).toEqual([null, null, null, null]);
});

test("weigert een ander CSV-bestand", () => {
  expect(() => parseExport("naam,prijs\nx,1\n")).toThrow(ExportError);
});
