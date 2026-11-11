import type { RetentionQuery, RevenueQuery } from './api';

export const reportKeys = {
  all: ['reports'] as const,
  revenue: (q: RevenueQuery) => [...reportKeys.all, 'revenue', q] as const,
  retention: (q: RetentionQuery) => [...reportKeys.all, 'retention', q] as const,
};
