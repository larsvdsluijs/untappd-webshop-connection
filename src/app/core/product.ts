export interface ShopProduct {
  title: string;
  brewery?: string;
  style?: string;
  /** Begin van de omschrijving; alleen gebruikt om de soort te bepalen. */
  hint?: string;
  /** De tekst van de webshop over dit bier, met regeleinden. */
  description?: string;
  abv?: number | null;
  price?: number | null;
  /** Inhoud in cl. */
  volume?: number;
  packaging?: 'Blik' | 'Fles';
  country?: string;
  /** Untappd-score en aantal beoordelingen, als de shop die noemt. */
  rating?: number;
  ratings?: number;
  url?: string;
  /** Het nummer van het bier op Untappd, als de shop ernaar linkt. Dan hoeven we niet op naam te raden. */
  untappdId?: number | null;
  image?: string;
}
