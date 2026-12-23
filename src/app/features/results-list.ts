import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Result, Status } from '../core/compare';
import { favoriteKey } from '../core/favorites';
import { ShopProduct } from '../core/product';

const STEP = 100;

@Component({
  selector: 'app-results-list',
  imports: [CurrencyPipe],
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
  protected readonly key = favoriteKey;

  // Na een andere filterkeuze weer bovenaan beginnen.
  protected readonly limit = linkedSignal(() => (this.results(), STEP));
  protected readonly visible = computed(() => this.results().slice(0, this.limit()));

  protected readonly labels: Record<Status, string> = {
    new: '✓ Nog niet gedronken',
    drunk: '✕ Al gedronken',
    check: '? Controleren',
    unknown: '– Onbekend',
  };
  protected readonly styles: Record<Status, string> = {
    new: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200',
    drunk: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200',
    check: 'bg-line text-foreground',
    unknown: 'bg-line text-muted',
  };

  protected showMore() {
    this.limit.update((n) => n + STEP);
  }
}
