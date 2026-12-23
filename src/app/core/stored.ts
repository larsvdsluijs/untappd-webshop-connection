import { signal } from '@angular/core';

/** Een signal dat in deze browser bewaard blijft. Er gaat niets naar een server. */
export function storedSignal<T>(key: string, fallback: T) {
  const raw = localStorage.getItem(key);
  const value = signal<T>(raw ? JSON.parse(raw) : fallback);
  return {
    value: value.asReadonly(),
    set(next: T) {
      localStorage.setItem(key, JSON.stringify(next));
      value.set(next);
    },
  };
}
