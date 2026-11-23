import type { ListingQuery, ListingReportQuery } from './api';

export const listingKeys = {
  all: ['admin-listings'] as const,
  list: (q: ListingQuery) => [...listingKeys.all, 'list', q] as const,
  summary: () => [...listingKeys.all, 'summary'] as const,
  one: (tenantId: string) => [...listingKeys.all, 'one', tenantId] as const,
  preview: (tenantId: string) => [...listingKeys.all, 'preview', tenantId] as const,
  reports: (q: ListingReportQuery) => [...listingKeys.all, 'reports', q] as const,
};
