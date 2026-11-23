import type { NearQuery, PricesQuery, PublicGymsQuery, UpcomingClassesQuery } from './api';

export const publicKeys = {
  all: ['public'] as const,
  gyms: (q: PublicGymsQuery) => [...publicKeys.all, 'gyms', q] as const,
  gym: (slug: string) => [...publicKeys.all, 'gym', slug] as const,
  areas: (q: { city?: string; near?: string }) => [...publicKeys.all, 'areas', q] as const,
  upcomingClasses: (q: UpcomingClassesQuery) => [...publicKeys.all, 'upcoming-classes', q] as const,
  activities: (q: NearQuery) => [...publicKeys.all, 'activities', q] as const,
  prices: (q: PricesQuery) => [...publicKeys.all, 'prices', q] as const,
};

/** Every cached public-site read carries this tag; `refreshPublicSite()` expires them together. */
export const PUBLIC_CACHE_TAG = 'public-site';
