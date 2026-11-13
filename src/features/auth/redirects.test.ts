import { describe, expect, it } from 'vitest';

import { afterSignIn } from './redirects';

describe('afterSignIn', () => {
  const gym = { tenantId: 't1' };
  const admin = { tenantId: null, isPlatformAdmin: true };
  const manyGyms = { tenantId: null };

  it('follows next when the session works in a gym', () => {
    expect(afterSignIn('/settings', gym)).toBe('/settings');
    expect(afterSignIn(null, gym)).toBe('/dashboard');
  });

  it('never leaves the site', () => {
    expect(afterSignIn('https://evil.example', gym)).toBe('/dashboard');
    expect(afterSignIn('//evil.example', gym)).toBe('/dashboard');
  });

  it('sends a session without a gym home instead of into the gym app', () => {
    expect(afterSignIn('/settings', admin)).toBe('/admin/billing');
    expect(afterSignIn('/settings', manyGyms)).toBe('/select-gym');
  });

  it('keeps next for pages that work without a gym', () => {
    expect(afterSignIn('/admin/billing?tab=gyms', admin)).toBe('/admin/billing?tab=gyms');
    expect(afterSignIn('/select-gym', manyGyms)).toBe('/select-gym');
    expect(afterSignIn('/administrator', admin)).toBe('/admin/billing');
  });
});
