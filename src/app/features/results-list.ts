import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Result } from '../core/compare';
import { favoriteKey } from '../core/favorites';
import { ShopProduct } from '../core/product';
import { STATUS_LABELS, STATUS_STYLES } from './status';

const STEP = 100;

@Component({
  selector: 'app-results-list',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './results-list.html',
})
export class ResultsList {
  readonly results = input.required<Result[]>();
  readonly answer = output<{ key: string; value: boolean | null }>();

  readonly favorites = input.required<Map<string, string>>();
  /** Alleen in de favorietenweergave: dan staat de shop op de kaart. */
  readonly showShop = input(false);
  readonly friendNames = input.required<string[]>();
  /** Zonder eigen CSV weten we niets, dus dan ook geen "nog niet gedronken". */
  readonly hasOwnExport = input.required<boolean>();
  readonly favorite = output<ShopProduct>();
  /** De route naar de detailpagina van een bier. */
  readonly linkFor = input.required<(product: ShopProduct) => string[]>();
  protected readonly key = favoriteKey;

  /** Verandert bij een andere filterkeuze of shop; dan beginnen we weer bij de eerste bieren. */
  readonly resetKey = input<unknown>();
  protected readonly limit = linkedSignal(() => (this.resetKey(), STEP));
  protected readonly visible = computed(() => this.results().slice(0, this.limit()));

  protected readonly labels = STATUS_LABELS;
  protected readonly styles = STATUS_STYLES;

  protected showMore() {
    this.limit.update((n) => n + STEP);
  }
}
