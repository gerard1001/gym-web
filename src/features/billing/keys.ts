import type { BillingAccountListQuery, StatementQuery } from './api';

export const billingKeys = {
  all: ['billing'] as const,
  list: (q: BillingAccountListQuery) => [...billingKeys.all, 'list', q] as const,
  detail: (id: string) => [...billingKeys.all, 'detail', id] as const,
  statement: (id: string, q: StatementQuery) => [...billingKeys.all, 'statement', id, q] as const,
};
