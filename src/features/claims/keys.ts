import type { ClaimListQuery } from './api';

export const claimKeys = {
  all: ['payment-claims'] as const,
  list: (q: ClaimListQuery) => [...claimKeys.all, 'list', q] as const,
};
