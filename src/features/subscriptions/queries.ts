'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { memberKeys } from '@/features/members/keys';
import { paymentKeys } from '@/features/payments/keys';

import { type SaleInput, subscriptionsApi } from './api';

export const subscriptionKeys = {
  all: ['subscriptions'] as const,
  preview: (memberId: string, body: SaleInput) =>
    [...subscriptionKeys.all, 'preview', memberId, body] as const,
};

/** Live price/dates preview while the sale form changes (pass debounced input). */
export function useSalePreview(memberId: string, body: SaleInput | null) {
  return useQuery({
    queryKey: subscriptionKeys.preview(memberId, body ?? {}),
    queryFn: ({ signal }) => subscriptionsApi.preview(memberId, body!, signal),
    enabled: !!body && !!(body.planId || body.priceOptionId),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useSellMembership(memberId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SaleInput) => subscriptionsApi.create(memberId, body),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: memberKeys.all }),
        qc.invalidateQueries({ queryKey: paymentKeys.all }),
      ]),
  });
}
