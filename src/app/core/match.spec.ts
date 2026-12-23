import { expect, test } from "vitest";
import { createMatcher } from "./match";

const match = createMatcher([
  { bid: 1, name: "Zatte", brewery: "Brouwerij 't IJ", abv: 8 },
  { bid: 2, name: "Hel & Verdoemenis", brewery: "Brouwerij de Molen", abv: 10 },
]);

test("herkent een bier ondanks inhoud, verpakking en prijs", () => {
  expect(match({ title: "Brouwerij 't IJ - Zatte 33cl blik € 2,95" }).kind).toBe("certain");
  expect(match({ title: "Zatte", brewery: "'t IJ", abv: 8 }).kind).toBe("certain");
});

test("barrel aged is een ander bier; een jaargang vraagt om controle", () => {
  expect(match({ title: "De Molen Hel & Verdoemenis Bourbon Barrel Aged" }).kind).toBe("none");
  expect(match({ title: "De Molen Hel & Verdoemenis 2019" }).kind).toBe("probable");
});

test("een ander alcoholpercentage is nooit zeker", () => {
  expect(match({ title: "'t IJ Zatte", abv: 6.5 }).kind).toBe("probable");
});

test("zonder brouwerij is een gelijke naam niet zeker", () => {
  expect(match({ title: "Zatte" }).kind).toBe("probable");
});

test("onbekende bieren en pakketten", () => {
  expect(match({ title: "Uiltje Bird of Prey" }).kind).toBe("none");
  expect(match({ title: "'t IJ proefpakket 6 flessen" }).kind).toBe("unknown");
});

test("Zatte is geen Natte", () => {
  const only = createMatcher([{ bid: 3, name: "Natte", brewery: "Brouwerij 't IJ", abv: 6.5 }]);
  expect(only({ title: "Brouwerij 't IJ Zatte" }).kind).not.toBe("certain");
});

test("0.0% in de titel is niet de gewone versie, NAIPA is geen NEIPA", () => {
  const two = createMatcher([
    { bid: 4, name: "Affligem Blonde", brewery: "Affligem", abv: 6.7 },
    { bid: 5, name: "Schultenbräu NEIPA", brewery: "ALDI", abv: 0.3 },
  ]);
  expect(two({ title: "Affligem Blond 0.0%" }).kind).not.toBe("certain");
  expect(two({ title: "ALDI Schultenbräu NAIPA" }).kind).not.toBe("certain");
});


test("alcoholvrij wordt niet vergeleken met de gewone versie", () => {
  const lucy = createMatcher([{ bid: 6, name: "Juicy Lucy", brewery: "Uiltje Brewing Company", abv: 6.5 }]);
  expect(lucy({ title: "Het Uiltje Juicy Lucy 0.2%", brewery: "Het Uiltje" }).kind).toBe("none");
  expect(lucy({ title: "Uiltje Juicy Lucy alcoholvrij" }).kind).toBe("none");
  expect(lucy({ title: "Uiltje Juicy Lucy", brewery: "Uiltje", abv: 6.5 }).kind).toBe("certain");
});

test("duidelijk andere bieren leveren geen controlevraag op", () => {
  const own = createMatcher([
    { bid: 10, name: "Oathbinder Bourbon BA (Silver Series)", brewery: "Pühaste", abv: 14 },
    { bid: 11, name: "7 Year Anniversary Smoothie Sour Ale", brewery: "Ārpus Brewing Co.", abv: 4.5 },
    { bid: 12, name: "Bourbon County Brand Stout (2024) 14.7%", brewery: "Goose Island Beer Co.", abv: 14.7 },
    { bid: 13, name: "Kon Minder", brewery: "Baxbier", abv: 5.5 },
  ]);
  expect(own({ title: "Pühaste Muerte De Tiki - Bourbon BA (Silver Series)", brewery: "Pühaste" }).kind).toBe("none");
  expect(own({ title: "Ārpus 9 Year Anniversary Cherry Smoothie Sour Ale", brewery: "Ārpus Brewing Co." }).kind).toBe("none");
  expect(own({ title: "Goose Island Bourbon County Brand Stout (2026)", brewery: "Goose Island" }).kind).toBe("none");
  expect(own({ title: "Baxbier Fresh Hops Kon Minder 2026", brewery: "Baxbier" }).kind).toBe("none");
  expect(own({ title: "Baxbier Kon Minder", brewery: "Baxbier" }).kind).toBe("certain");
});

test("Rochefort 8 wordt herkend ondanks de andere brouwerijnaam", () => {
  const own = createMatcher([{ bid: 14, name: "Trappistes Rochefort 8", brewery: "Abbaye Notre-Dame de Saint-Rémy", abv: 9.2 }]);
  expect(own({ title: "Rochefort 8", brewery: "Rochefort", abv: 9.2 }).kind).toBe("certain");
  expect(own({ title: "Rochefort 10", brewery: "Rochefort" }).kind).toBe("none");
});

test("een unieke biernaam volstaat, een algemene naam niet", () => {
  const own = createMatcher([
    { bid: 15, name: "Vedett Extra Playa", brewery: "Duvel Moortgat", abv: 5.2 },
    { bid: 16, name: "Session IPA", brewery: "Poppels Bryggeri", abv: 4.5 },
    { bid: 17, name: "Motor Oil / Motorolie", brewery: "Moersleutel Craft Brewery", abv: 12 },
  ]);
  expect(own({ title: "Vedett Extra Playa", abv: 5.2 }).kind).toBe("certain");
  expect(own({ title: "BrewDog Wingman Session IPA", abv: 4.5 }).kind).not.toBe("certain");
  expect(own({ title: "De Moersleutel Motor Oil 75cl", brewery: "Moersleutel", abv: 12 }).kind).toBe("certain");
});

test("samengestelde brouwerijnaam werkt in beide schrijfwijzen", () => {
  const own = createMatcher([{ bid: 18, name: "Strandgaper", brewery: "Scheldebrouwerij", abv: 6.2 }]);
  expect(own({ title: "Scheldebrouwerij Strandgaper" }).kind).toBe("certain");
  expect(own({ title: "Schelde Strandgaper" }).kind).toBe("certain");
});
