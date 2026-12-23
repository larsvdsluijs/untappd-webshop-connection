import { afterEach, expect, test, vi } from 'vitest';
import { cachedCatalog, MAX_AGE_MS } from './catalog-cache';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('haalt pas na 10 minuten opnieuw op', async () => {
  const stored = new Map<string, Response>();
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (key: string) => stored.get(key)?.clone(),
      put: async (key: string, response: Response) => void stored.set(key, response),
    }),
  });
  vi.useFakeTimers({ toFake: ['Date'] });
  const load = vi.fn(async () => ({ products: [], fetchedAt: 'nu' }));

  await cachedCatalog('shop', load);
  vi.advanceTimersByTime(MAX_AGE_MS - 1);
  await cachedCatalog('shop', load);
  expect(load).toHaveBeenCalledTimes(1);

  vi.advanceTimersByTime(1);
  await cachedCatalog('shop', load);
  expect(load).toHaveBeenCalledTimes(2);
});
