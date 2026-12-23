import { DatePipe } from '@angular/common';
import { Component, computed, input, model, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Person } from '../core/compare';
import { parseExport } from '../core/parse-export';
import { SHOPS } from '../shops/shops';

@Component({
  selector: 'app-navbar',
  imports: [DatePipe, RouterLink],
  templateUrl: './navbar.html',
  host: { class: 'block border-b border-line bg-surface lg:sticky lg:top-0 lg:z-10' },
})
export class Navbar {
  readonly shopId = input.required<string>();
  readonly people = input.required<Person[]>();
  readonly favoriteCount = input.required<number>();
  readonly favoritesOpen = model.required<boolean>();
  readonly shopChange = output<string>();
  readonly home = output<void>();
  readonly peopleChange = output<Person[]>();

  protected readonly shops = SHOPS;
  protected readonly friendsOpen = signal(false);
  protected readonly friendName = signal('');
  protected readonly error = signal('');
  protected readonly me = computed(() => this.people().find((p) => p.me));
  protected readonly friends = computed(() => this.people().filter((p) => !p.me));

  protected async load(event: Event, me: boolean) {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    if (!file) return;
    this.error.set('');
    try {
      const { checkIns } = parseExport(await file.text());
      const beers = new Map(checkIns.map((c) => [c.bid, { bid: c.bid, name: c.beerName, brewery: c.breweryName, abv: c.abv }]));
      const name = me ? 'Ik' : this.friendName().trim();
      const person: Person = { name, me, importedAt: new Date().toISOString(), beers: [...beers.values()] };
      const others = this.people().filter((p) => (me ? !p.me : p.me || p.name !== name));
      this.peopleChange.emit([...others, person]);
      if (!me) this.friendName.set('');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Het bestand kon niet worden gelezen.');
    }
    field.value = '';
  }

  protected remove(person: Person) {
    this.peopleChange.emit(this.people().filter((p) => p !== person));
  }
}
