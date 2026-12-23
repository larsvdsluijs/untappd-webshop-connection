import { Component, computed, ElementRef, signal, viewChild } from '@angular/core';
import { matchProducts, Person, toResult } from './core/compare';
import { activeCount, applyFilters, Filters, NO_FILTERS } from './core/filters';
import { Favorite, favoriteKey, toggleFavorite } from './core/favorites';
import { ShopProduct } from './core/product';
import { storedSignal } from './core/stored';
import { FilterPanel } from './features/filter-panel';
import { Navbar } from './features/navbar';
import { ResultsList } from './features/results-list';
import { fetchCatalog } from './shops/catalog';
import { Catalog, SHOPS } from './shops/shops';

@Component({
  selector: 'app-root',
  imports: [Navbar, FilterPanel, ResultsList],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'closeFilters()' },
})
export class App {
  protected readonly people = storedSignal<Person[]>('bier.personen', []);
  private readonly answers = storedSignal<Record<string, boolean>>('bier.antwoorden', {});
  protected readonly shopId = storedSignal<string>('bier.webshop', '');

  protected readonly favorites = storedSignal<Favorite[]>('bier.favorieten', []);
  protected readonly favoritesOpen = signal(false);
  /** Per favoriet de naam van de shop, voor het hartje en de kaart. */
  protected readonly favoriteShops = computed(() => new Map(this.favorites.value().map((f) => [favoriteKey(f.product), f.shop])));

  protected readonly filters = signal<Filters>(NO_FILTERS);
  protected readonly filtersOpen = signal(false);
  private readonly filterButton = viewChild<ElementRef<HTMLButtonElement>>('filterButton');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  protected readonly loading = signal('');
  protected readonly error = signal('');
  private readonly catalogs = signal<Record<string, Catalog>>({});

  protected readonly shop = computed(() => SHOPS.find((s) => s.id === this.shopId.value()));
  protected readonly catalog = computed(() => this.catalogs()[this.shopId.value()]);
  private readonly products = computed<ShopProduct[]>(() => {
    if (!this.favoritesOpen()) return this.catalog()?.products ?? [];
    // Is de shop al opgehaald, dan tonen we de actuele prijs in plaats van de bewaarde.
    const fresh = new Map(Object.values(this.catalogs()).flatMap((c) => c.products.map((p) => [favoriteKey(p), p] as const)));
    return this.favorites.value().map((f) => fresh.get(favoriteKey(f.product)) ?? f.product);
  });

  protected readonly hasOwnExport = computed(() => this.people.value().some((p) => p.me));
  protected readonly friendNames = computed(() => this.people.value().filter((p) => !p.me).map((p) => p.name));
  private readonly matches = computed(() => matchProducts(this.products(), this.people.value()));
  protected readonly results = computed(() => this.matches().map((m) => toResult(m, this.answers.value())));
  protected readonly filtered = computed(() => applyFilters(this.results(), this.filters(), this.friendNames().length));
  protected readonly activeFilters = computed(() => activeCount(this.filters()));

  constructor() {
    this.load();
  }

  protected updatePeople(people: Person[]) {
    this.people.set(people);
    // Na het wissen mag een statusfilter niet onzichtbaar blijven doorwerken.
    // Hetzelfde geldt voor keuzes over een verwijderde vriend.
    const names = new Set(people.filter((p) => !p.me).map((p) => p.name));
    const own = people.some((p) => p.me);
    this.filters.update((f) => ({
      ...f,
      status: own ? f.status : 'all',
      friends: names.size > 1 ? f.friends : 'all',
      perFriend: Object.fromEntries(
        Object.entries(f.perFriend).filter(([name, choice]) => names.has(name) && (own || choice === 'yes' || choice === 'no')),
      ),
    }));
  }

  protected openFilters() {
    this.filtersOpen.set(true);
    // Pas na het tonen kan de knop de focus krijgen.
    setTimeout(() => this.closeButton()?.nativeElement.focus());
  }

  protected closeFilters() {
    if (!this.filtersOpen()) return;
    this.filtersOpen.set(false);
    setTimeout(() => this.filterButton()?.nativeElement.focus());
  }

  protected showFavorites(open: boolean) {
    this.favoritesOpen.set(open);
    // Filterkeuzes uit de andere weergave zouden hier bieren verbergen.
    this.filters.set({ ...NO_FILTERS, sort: this.filters().sort });
  }

  protected toggle(product: ShopProduct) {
    const shop = this.favoriteShops().get(favoriteKey(product)) ?? this.shop()?.name ?? '';
    this.favorites.set(toggleFavorite(this.favorites.value(), shop, product));
  }

  protected selectShop(id: string) {
    this.favoritesOpen.set(false);
    this.shopId.set(id);
    // Brouwerijen en soorten verschillen per shop, dus die keuzes vervallen.
    this.filters.update((f) => ({ ...f, types: [], traits: [], breweries: [], packaging: [], volumes: [] }));
    this.load();
  }

  protected async load() {
    const shop = this.shop();
    this.error.set('');
    this.loading.set('');
    if (!shop || this.catalogs()[shop.id]) return;

    this.loading.set(`${shop.name} ophalen…`);
    try {
      const catalog = await fetchCatalog(shop, (n) => {
        if (this.shopId.value() === shop.id) this.loading.set(`${shop.name} ophalen… ${n} producten`);
      });
      this.catalogs.update((all) => ({ ...all, [shop.id]: catalog }));
    } catch (error) {
      if (this.shopId.value() === shop.id) this.error.set(error instanceof Error ? error.message : `${shop.name} is niet bereikbaar.`);
    }
    // Intussen kan een andere shop gekozen zijn; die beheert dan zijn eigen melding.
    if (this.shopId.value() === shop.id) this.loading.set('');
  }

  /** `null` wist een eerder antwoord. */
  protected remember({ key, value }: { key: string; value: boolean | null }) {
    const answers = { ...this.answers.value() };
    if (value === null) delete answers[key];
    else answers[key] = value;
    this.answers.set(answers);
  }
}
