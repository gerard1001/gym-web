import type { PaymentListQuery } from './api';

export const paymentKeys = {
  all: ['payments'] as const,
  lists: () => [...paymentKeys.all, 'list'] as const,
  list: (query: PaymentListQuery) => [...paymentKeys.lists(), query] as const,
  detail: (id: string) => [...paymentKeys.all, 'detail', id] as const,
  receipt: (id: string) => [...paymentKeys.all, 'receipt', id] as const,
  refunds: (q: object) => [...paymentKeys.all, 'refunds', q] as const,
};
