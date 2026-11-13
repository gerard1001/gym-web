import type { PublicGymsQuery } from './api';

export const publicKeys = {
  all: ['public'] as const,
  gyms: (q: PublicGymsQuery) => [...publicKeys.all, 'gyms', q] as const,
};
