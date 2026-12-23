import { Component, computed, input, model, signal } from '@angular/core';
import { Result } from '../core/compare';
import { activeCount, Filters, FriendChoice, NO_FILTERS, substylesWithin, volumeGroup } from '../core/filters';
import { normalizeName } from '../core/normalize';

type ListKey = 'types' | 'substyles' | 'alcohol' | 'countries' | 'traits' | 'breweries' | 'packaging' | 'volumes';

/** Elke waarde met het aantal bieren, meest voorkomende eerst. */
function options(values: (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'nl'));
}

@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.html',
})
export class FilterPanel {
  readonly results = input.required<Result[]>();
  readonly friendNames = input.required<string[]>();
  readonly filters = model.required<Filters>();
  readonly hasOwnExport = input.required<boolean>();

  protected readonly brewerySearch = signal('');
  protected readonly active = computed(() => activeCount(this.filters()));
  protected readonly friendChoices: { value: FriendChoice; label: string; needsOwn: boolean }[] = [
    { value: 'yes', label: 'Wel', needsOwn: false },
    { value: 'no', label: 'Niet', needsOwn: false },
    { value: 'both', label: 'Allebei', needsOwn: true },
    { value: 'neither', label: 'Geen van beiden', needsOwn: true },
  ];

  /** Nog een keer op dezelfde knop zet de keuze weer uit. */
  protected chooseFriend(name: string, choice: FriendChoice) {
    const perFriend = { ...this.filters().perFriend };
    if (perFriend[name] === choice) delete perFriend[name];
    else perFriend[name] = choice;
    this.set('perFriend', perFriend);
  }

  protected readonly statuses = [
    { value: 'all', label: 'Alles' },
    { value: 'new', label: 'Nog niet gedronken' },
    { value: 'drunk', label: 'Al gedronken' },
    { value: 'check', label: 'Controleren' },
    { value: 'unknown', label: 'Onbekend' },
  ] as const;

  protected readonly withoutAbv = computed(() => this.results().filter((r) => r.product.abv == null).length);

  private readonly types = computed(() => options(this.results().map((r) => r.type)));
  private readonly substyles = computed(() => options(substylesWithin(this.results(), this.filters().types)));
  private readonly alcohol = computed(() => options(this.results().map((r) => r.alcohol)));
  private readonly countries = computed(() => options(this.results().map((r) => r.country)));
  protected readonly hasRatings = computed(() => this.results().some((r) => r.product.rating));
  protected readonly ratingSteps = [3.5, 3.75, 4, 4.25];
  private readonly traits = computed(() => options(this.results().flatMap((r) => r.traits)));
  private readonly packaging = computed(() => options(this.results().map((r) => r.product.packaging)));
  private readonly volumes = computed(() => options(this.results().map((r) => volumeGroup(r.product.volume))));
  private readonly breweries = computed(() => options(this.results().map((r) => r.product.brewery)));

  protected readonly shownBreweries = computed(() => {
    const term = normalizeName(this.brewerySearch());
    const chosen = this.filters().breweries;
    return this.breweries()
      .filter((b) => chosen.includes(b.value) || !term || normalizeName(b.value).includes(term))
      .sort((a, b) => Number(chosen.includes(b.value)) - Number(chosen.includes(a.value)))
      .slice(0, 40);
  });

  /** Alleen groepen tonen waarvoor deze webshop gegevens levert. */
  protected readonly groups = computed(() =>
    [
      { key: 'types' as ListKey, title: 'Biersoort', options: this.types() },
      { key: 'substyles' as ListKey, title: 'Stijl', options: this.substyles() },
      { key: 'traits' as ListKey, title: 'Kenmerken', options: this.traits() },
      { key: 'alcohol' as ListKey, title: 'Sterkte', options: this.alcohol() },
      { key: 'countries' as ListKey, title: 'Land', options: this.countries() },
      { key: 'packaging' as ListKey, title: 'Verpakking', options: this.packaging() },
      { key: 'volumes' as ListKey, title: 'Inhoud', options: this.volumes() },
    ].filter((group) => group.options.length > 0),
  );

  protected set<K extends keyof Filters>(key: K, value: Filters[K]) {
    this.filters.update((f) => ({ ...f, [key]: value }));
  }

  protected toggle(key: ListKey, value: string) {
    const current = this.filters()[key];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    this.set(key, next);
    if (key === 'types') {
      // Een stijl die niet bij de gekozen biersoort hoort, zou onzichtbaar alles wegfilteren.
      const available = new Set(substylesWithin(this.results(), next));
      this.set('substyles', this.filters().substyles.filter((s) => available.has(s)));
    }
  }

  protected setNumber(key: 'abvMin' | 'abvMax' | 'priceMin' | 'priceMax', event: Event) {
    const raw = (event.target as HTMLInputElement).value;
    this.set(key, raw === '' ? null : Number(raw));
  }

  protected reset() {
    this.brewerySearch.set('');
    this.filters.set({ ...NO_FILTERS, sort: this.filters().sort });
  }
}
