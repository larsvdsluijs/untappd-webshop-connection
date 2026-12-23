import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Result } from '../core/compare';
import { STATUS_LABELS, STATUS_STYLES } from './status';

@Component({
  selector: 'app-beer-detail',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './beer-detail.html',
})
export class BeerDetail {
  readonly result = input.required<Result>();
  readonly shopName = input.required<string>();
  readonly isFavorite = input.required<boolean>();
  readonly friendNames = input.required<string[]>();
  readonly hasOwnExport = input.required<boolean>();
  readonly favorite = output<void>();
  readonly answer = output<{ key: string; value: boolean | null }>();
  readonly typeChosen = output<string>();

  protected readonly labels = STATUS_LABELS;
  protected readonly styles = STATUS_STYLES;

  /** De lijst gebruikt kleine plaatjes; hier vragen we een grotere versie als de shop die heeft. */
  protected readonly image = computed(() => this.result().product.image?.replace('width=160', 'width=800').replace('w_160,h_160', 'w_800,h_800'));

  protected readonly untappdUrl = computed(() => {
    const { beer, product } = this.result();
    if (beer) return `https://untappd.com/beer/${beer.bid}`;
    return `https://untappd.com/search?q=${encodeURIComponent(product.title)}`;
  });

  /** Alleen de gegevens die de shop echt levert. */
  protected readonly facts = computed(() => {
    const { product, type, substyles, traits, country, alcohol } = this.result();
    const rating = product.rating && `★ ${product.rating}${product.ratings ? ` (${product.ratings} beoordelingen)` : ''}`;
    return [
      ['Brouwerij', product.brewery],
      ['Biersoort', type],
      ['Stijl', product.style],
      ['Kenmerken', [...new Set([...substyles, ...traits])].join(', ')],
      ['Land', country],
      ['Alcohol', product.abv != null ? `${product.abv}%` : undefined],
      ['Sterkte', alcohol],
      ['Inhoud', product.volume ? `${product.volume} cl` : undefined],
      ['Verpakking', product.packaging],
      ['Untappd-score', rating],
    ].filter((fact): fact is [string, string] => !!fact[1]);
  });
}
