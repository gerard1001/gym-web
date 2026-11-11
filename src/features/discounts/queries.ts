'use client';

import { useQuery } from '@tanstack/react-query';

import { type DiscountListQuery, discountsApi } from './api';

export const discountKeys = {
  all: ['discounts'] as const,
  list: (q: DiscountListQuery) => [...discountKeys.all, 'list', q] as const,
};

/** Discounts staff can apply to a sale of this plan today. */
export function useSaleDiscounts(planId: string | null, enabled = true) {
  const query: DiscountListQuery = { forSale: 'true', planId: planId ?? undefined };
  return useQuery({
    queryKey: discountKeys.list(query),
    queryFn: () => discountsApi.list(query),
    enabled: enabled && !!planId,
    staleTime: 5 * 60 * 1000,
  });
}
