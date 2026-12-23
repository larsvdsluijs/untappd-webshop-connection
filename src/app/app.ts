import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterLink } from '@angular/router';
import { matchProducts, Person, toResult } from './core/compare';
import { activeCount, applyFilters, Filters, NO_FILTERS } from './core/filters';
import { Favorite, favoriteKey, toggleFavorite } from './core/favorites';
import { ShopProduct } from './core/product';
import { beerSlug } from './core/beer-slug';
import { storedSignal } from './core/stored';
import { BeerDetail } from './features/beer-detail';
import { FilterPanel } from './features/filter-panel';
import { Navbar } from './features/navbar';
import { ResultsList } from './features/results-list';
import { fetchCatalog } from './shops/catalog';
import { cachedCatalog } from './shops/catalog-cache';
import { Catalog, SHOPS } from './shops/shops';

@Component({
  selector: 'app-root',
  imports: [Navbar, FilterPanel, ResultsList, BeerDetail, RouterLink],
  templateUrl: './app.html',
  host: { '(document:keydown.escape)': 'closeFilters()' },
})
export class App {
  protected readonly people = storedSignal<Person[]>('bier.personen', []);
  private readonly answers = storedSignal<Record<string, boolean>>('bier.antwoorden', {});
  protected readonly strict = storedSignal<boolean>('bier.streng', false);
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
  protected readonly results = computed(() => this.matches().map((m) => toResult(m, this.answers.value(), this.strict.value())));
  protected readonly filtered = computed(() => applyFilters(this.results(), this.filters(), this.friendNames().length));
  protected readonly activeFilters = computed(() => activeCount(this.filters()));

  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly url = signal(this.router.url);
  private overviewScroll = 0;
  protected readonly resetKey = computed(() => [this.filters(), this.shopId.value(), this.favoritesOpen()]);

  protected readonly onDetail = computed(() => this.url().startsWith('/bier/'));
  /** Shop en bier uit de route /bier/:shop/:beer. */
  private readonly route = computed(() => {
    const [, shop, beer] = this.router.parseUrl(this.url()).root.children['primary']?.segments.map((s) => s.path) ?? [];
    return { shop: SHOPS.find((s) => s.id === shop), beer };
  });
  protected readonly detail = computed(() => {
    const { shop, beer } = this.route();
    if (!shop || !beer) return undefined;
    // Eerst het actuele assortiment; een favoriet tonen we ook als de shop niet geladen is.
    const product =
      this.catalogs()[shop.id]?.products.find((p) => beerSlug(p) === beer) ??
      this.favorites.value().find((f) => f.shop === shop.name && beerSlug(f.product) === beer)?.product;
    return product && toResult(matchProducts([product], this.people.value())[0], this.answers.value(), this.strict.value());
  });
  protected readonly detailShop = computed(() => this.route().shop?.name ?? '');

  protected readonly linkFor = (product: ShopProduct) => {
    const favoriteShop = this.favoritesOpen() ? this.favoriteShops().get(favoriteKey(product)) : undefined;
    return ['/bier', SHOPS.find((s) => s.name === favoriteShop)?.id ?? this.shopId.value(), beerSlug(product)];
  };

  constructor() {
    // We herstellen de scrollpositie zelf; de browser zou dat te vroeg doen.
    history.scrollRestoration = 'manual';
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart && !this.onDetail()) this.overviewScroll = window.scrollY;
      if (event instanceof NavigationEnd) {
        this.url.set(event.urlAfterRedirects);
        // Een gedeelde link kan naar een andere shop wijzen dan de gekozen.
        const shop = this.route().shop;
        if (this.onDetail() && !this.favoritesOpen() && shop && shop.id !== this.shopId.value()) {
          this.overviewScroll = 0;
          this.switchShop(shop.id);
        }
        // Pas scrollen als de juiste weergave op het scherm staat.
        afterNextRender(() => window.scrollTo(0, this.onDetail() ? 0 : this.overviewScroll), { injector: this.injector });
      }
    });
    this.load();
  }

  /** Klik op het logo: bovenaan het gewone overzicht. De router regelt het wisselen van pagina. */
  protected goHome() {
    if (this.favoritesOpen()) this.showFavorites(false);
    this.overviewScroll = 0;
    // Sta je al op het overzicht, dan navigeert er niets en scrollen we zelf.
    if (!this.onDetail()) window.scrollTo(0, 0);
  }

  /** Vanuit het kruimelpad: het overzicht met alleen deze biersoort. */
  protected showType(type: string) {
    this.filters.set({ ...NO_FILTERS, sort: this.filters().sort, types: [type] });
    this.overviewScroll = 0;
    this.router.navigateByUrl('/');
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
    this.overviewScroll = 0;
    this.router.navigateByUrl('/');
    this.favoritesOpen.set(open);
    // Filterkeuzes uit de andere weergave zouden hier bieren verbergen.
    this.filters.set({ ...NO_FILTERS, sort: this.filters().sort });
  }

  protected toggle(product: ShopProduct) {
    const known = this.favoriteShops().get(favoriteKey(product));
    const shop = known ?? (this.onDetail() ? this.detailShop() : (this.shop()?.name ?? ''));
    this.favorites.set(toggleFavorite(this.favorites.value(), shop, product));
  }

  protected selectShop(id: string) {
    this.overviewScroll = 0;
    this.router.navigateByUrl('/');
    this.favoritesOpen.set(false);
    this.switchShop(id);
  }

  private switchShop(id: string) {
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
      const catalog = await cachedCatalog(shop.id, () =>
        fetchCatalog(shop, (n) => {
          if (this.shopId.value() === shop.id) this.loading.set(`${shop.name} ophalen… ${n} producten`);
        }),
      );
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
