import { describe, expect, it } from 'vitest';

import { formatMoney, toLocalInput, zonedIso } from './format';

describe('zonedIso', () => {
  it('adds the zone offset to a local gym time', () => {
    expect(zonedIso('2026-12-25T06:00', 'Africa/Kigali')).toBe('2026-12-25T06:00:00+02:00');
    expect(zonedIso('2026-12-25T06:00', 'UTC')).toBe('2026-12-25T06:00:00+00:00');
  });

  it('round-trips through toLocalInput', () => {
    expect(toLocalInput('2026-12-25T06:00:00+02:00', 'Africa/Kigali')).toBe('2026-12-25T06:00');
  });
});

describe('formatMoney', () => {
  it('shows the currency code, not a symbol', () => {
    expect(formatMoney(30000, 'RWF')).toBe('RWF 30,000');
  });
});
