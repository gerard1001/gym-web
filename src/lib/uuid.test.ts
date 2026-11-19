import { afterEach, expect, it, vi } from 'vitest';

import { uuid } from './uuid';

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => vi.unstubAllGlobals());

it('makes a v4 uuid', () => expect(uuid()).toMatch(V4));

it('works without crypto.randomUUID (plain-http pages)', () => {
  const real = globalThis.crypto;
  vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => real.getRandomValues(a) });
  const a = uuid();
  expect(a).toMatch(V4);
  expect(uuid()).not.toBe(a);
});
